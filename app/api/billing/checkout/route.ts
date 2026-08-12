import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { stripe } from "@/lib/stripe";
import { siteUrl } from "@/lib/utils";

const schema = z.object({
  planCode: z.enum(["premium_customer", "managed_domain", "byo_domain"]),
  interval: z.enum(["month", "year"]),
});

export async function POST(request: NextRequest) {
  try {
    if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
    const user = await requireActiveUser();
    if (!rateLimit(`billing-checkout:${user.id}`).ok) return NextResponse.json({ message: "Too many requests." }, { status: 429 });
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ message: "Choose a valid plan and billing interval." }, { status: 400 });
    if (!stripe) return NextResponse.json({ message: "Subscription billing is not configured." }, { status: 503 });

    const supabase = createSupabaseAdminClient();
    const { data: plan, error: planError } = await supabase
      .from("plans")
      .select("id, code, name, stripe_price_monthly_id, stripe_price_yearly_id")
      .eq("code", parsed.data.planCode)
      .eq("status", "active")
      .maybeSingle();
    if (planError || !plan) return NextResponse.json({ message: "This plan is not available." }, { status: 404 });
    const priceId = parsed.data.interval === "month" ? plan.stripe_price_monthly_id : plan.stripe_price_yearly_id;
    if (!priceId) return NextResponse.json({ message: "This plan price has not been configured by the owner." }, { status: 503 });

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("stripe_customer_id")
      .eq("id", user.id)
      .maybeSingle();
    if (profileError) throw new Error("Unable to load the billing profile.");
    let customerId = profile?.stripe_customer_id || null;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { userId: user.id },
      }, { idempotencyKey: `hub-customer-${user.id}` });
      customerId = customer.id;
      const { error } = await supabase.from("profiles").update({ stripe_customer_id: customerId }).eq("id", user.id);
      if (error) throw new Error("Unable to save the Stripe customer reference.");
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      client_reference_id: user.id,
      line_items: [{ price: priceId, quantity: 1 }],
      allow_promotion_codes: true,
      metadata: { type: "subscription", userId: user.id, planId: plan.id, planCode: plan.code, interval: parsed.data.interval },
      subscription_data: { metadata: { userId: user.id, planId: plan.id, planCode: plan.code } },
      success_url: siteUrl("/portal/billing?checkout=success"),
      cancel_url: siteUrl("/pricing?checkout=cancelled"),
    }, { idempotencyKey: `subscription-checkout-${user.id}-${plan.id}-${parsed.data.interval}` });
    if (!session.url) throw new Error("Stripe did not return a subscription checkout URL.");
    return NextResponse.json({ url: session.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to start subscription checkout.";
    const status = message === "Unauthorized" ? 401 : message === "Account suspended" ? 403 : 500;
    return NextResponse.json({ message: status === 500 ? "Unable to start subscription checkout." : message }, { status });
  }
}
