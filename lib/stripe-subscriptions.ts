import "server-only";

import Stripe from "stripe";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { stripe } from "@/lib/stripe";

function id(value: string | { id: string } | null | undefined) {
  return typeof value === "string" ? value : value?.id || null;
}

function internalStatus(status: Stripe.Subscription.Status) {
  if (status === "canceled") return "cancelled";
  if (status === "incomplete_expired") return "expired";
  return status;
}

function iso(timestamp: number | null | undefined) {
  return timestamp ? new Date(timestamp * 1000).toISOString() : null;
}

export async function reconcileStripeSubscription(
  subscription: Stripe.Subscription,
  stripeEventId: string,
  checkoutSessionId?: string | null,
) {
  const supabase = createSupabaseAdminClient();
  const customerId = id(subscription.customer);
  let userId = subscription.metadata.userId?.trim() || null;
  let planId = subscription.metadata.planId?.trim() || null;

  const { data: existing } = await supabase
    .from("subscriptions")
    .select("id, user_id, plan_id, status")
    .eq("stripe_subscription_id", subscription.id)
    .maybeSingle();
  userId ||= existing?.user_id || null;
  planId ||= existing?.plan_id || null;

  if (!userId && customerId) {
    const { data } = await supabase.from("profiles").select("id").eq("stripe_customer_id", customerId).maybeSingle();
    userId = data?.id || null;
  }
  if (!planId) {
    const priceIds = subscription.items.data.map((item) => item.price.id).filter(Boolean);
    if (priceIds.length) {
      const { data } = await supabase.from("plans").select("id")
        .or(priceIds.flatMap((priceId) => [`stripe_price_monthly_id.eq.${priceId}`, `stripe_price_yearly_id.eq.${priceId}`]).join(","))
        .limit(1).maybeSingle();
      planId = data?.id || null;
    }
  }
  if (!userId || !planId) throw new Error("Stripe subscription cannot be associated with a Hub user and plan.");

  const { data: plan, error: planError } = await supabase.from("plans").select("grace_period_days").eq("id", planId).single();
  if (planError || !plan) throw new Error("Stripe subscription references an unavailable plan.");
  const status = internalStatus(subscription.status);
  const graceEndsAt = status === "past_due"
    ? new Date(Date.now() + Number(plan.grace_period_days || 0) * 86_400_000).toISOString()
    : null;
  const interval = subscription.items.data[0]?.price.recurring?.interval;
  const payload = {
    user_id: userId,
    plan_id: planId,
    stripe_customer_id: customerId,
    stripe_subscription_id: subscription.id,
    stripe_checkout_session_id: checkoutSessionId || undefined,
    status,
    billing_interval: interval === "month" || interval === "year" ? interval : null,
    current_period_start: iso(subscription.current_period_start),
    current_period_end: iso(subscription.current_period_end),
    grace_ends_at: graceEndsAt,
    cancel_at_period_end: subscription.cancel_at_period_end,
    cancelled_at: iso(subscription.canceled_at),
    ended_at: iso(subscription.ended_at),
    metadata: { stripePriceIds: subscription.items.data.map((item) => item.price.id) },
  };
  const { data: saved, error } = await supabase.from("subscriptions")
    .upsert(payload, { onConflict: "stripe_subscription_id" }).select("id, status").single();
  if (error || !saved) throw new Error(`Unable to persist subscription: ${error?.message || "unknown error"}`);
  await supabase.from("subscription_status_history").upsert({
    subscription_id: saved.id,
    stripe_event_id: stripeEventId,
    from_status: existing?.status || null,
    to_status: status,
    reason: `stripe:${subscription.status}`,
    metadata: { cancelAtPeriodEnd: subscription.cancel_at_period_end },
  }, { onConflict: "stripe_event_id" });
  return saved;
}

export async function reconcileSubscriptionCheckout(event: Stripe.Event, session: Stripe.Checkout.Session) {
  if (!stripe) throw new Error("Stripe is not configured.");
  const subscriptionId = id(session.subscription);
  if (!subscriptionId) throw new Error("Subscription checkout is missing a Stripe subscription reference.");
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  return reconcileStripeSubscription(subscription, event.id, session.id);
}
