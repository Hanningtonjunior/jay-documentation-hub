import "server-only";

import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { fulfillFlightBooking } from "@/lib/flight-bookings";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { auditLog } from "@/lib/logging";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { stripe } from "@/lib/stripe";
import { reconcileStripeSubscription, reconcileSubscriptionCheckout } from "@/lib/stripe-subscriptions";
import { minorToAmount } from "@/lib/flight-money";

function paymentIntentId(session: Stripe.Checkout.Session) {
  if (typeof session.payment_intent === "string") return session.payment_intent;
  return session.payment_intent?.id || null;
}

function safeSessionSnapshot(session: Stripe.Checkout.Session) {
  return {
    id: session.id,
    client_reference_id: session.client_reference_id,
    payment_status: session.payment_status,
    amount_total: session.amount_total,
    currency: session.currency,
    payment_intent: paymentIntentId(session),
    metadata: session.metadata,
  };
}

async function processFlightPayment(event: Stripe.Event, session: Stripe.Checkout.Session) {
  const bookingId = session.metadata?.bookingId?.trim();
  if (!bookingId) throw new Error("Flight checkout session is missing bookingId metadata.");
  if (session.amount_total == null || !session.currency) {
    throw new Error("Flight checkout session is missing its amount or currency.");
  }

  const supabase = createSupabaseAdminClient();
  const intentId = paymentIntentId(session);
  const { data: recordedBookingId, error } = await supabase.rpc("record_flight_payment", {
    p_booking_id: bookingId,
    p_stripe_session_id: session.id,
    p_stripe_payment_intent_id: intentId,
    p_stripe_event_id: event.id,
    p_amount_minor: session.amount_total,
    p_currency: session.currency,
    p_raw_payment: safeSessionSnapshot(session),
  });
  if (error || recordedBookingId !== bookingId) {
    throw new Error(`Unable to record trusted flight payment: ${error?.message || "booking mismatch"}`);
  }

  const { data: booking, error: readError } = await supabase
    .from("flight_bookings")
    .select("customer_email, customer_amount, currency, invoice_id, invoices(invoice_number)")
    .eq("id", bookingId)
    .single();
  if (readError || !booking) throw new Error("Recorded flight booking could not be reloaded.");

  const invoiceRelation = booking.invoices as unknown as { invoice_number?: string | null } | null;
  const publicReference = invoiceRelation?.invoice_number || "Flight payment";
  await sendJayMailEvent({
    event: "payment.received",
    to: booking.customer_email,
    variables: {
      amount: Number(booking.customer_amount),
      currency: booking.currency,
      reference: publicReference,
      description: "Flight booking payment",
    },
    idempotencyKey: jayMailIdempotency.paymentReceived(intentId || session.id),
  });

  try {
    await fulfillFlightBooking(bookingId);
  } catch (error) {
    // The payment is durable and the booking remains explicitly pending. We
    // acknowledge Stripe so webhook retries cannot trigger an ambiguous order
    // creation retry; an admin can reconcile and retry safe failures.
    console.error("Payment received but Duffel fulfillment is pending", {
      bookingId,
      message: error instanceof Error ? error.message : "Unknown booking error",
    });
  }
}

async function processLegacyPayment(session: Stripe.Checkout.Session) {
  const supabase = createSupabaseAdminClient();
  const consultationId = session.metadata?.consultationId;
  const invoiceId = session.metadata?.invoiceId;
  const providerReference = paymentIntentId(session) || session.id;
  const amount = Number(session.amount_total || 0) / 100;
  const currency = session.currency || "usd";
  let paymentDescription = "Stripe payment";
  let recipient = session.customer_details?.email || session.customer_email || null;
  let userId: string | null = null;

  if (consultationId) {
    const { error } = await supabase
      .from("consultations")
      .update({ payment_status: "paid", stripe_session_id: session.id })
      .eq("id", consultationId);
    if (error) throw new Error(`Consultation payment update failed: ${error.message}`);
    paymentDescription = "Consultation payment";
  }

  if (invoiceId) {
    const { data: invoice, error: invoiceReadError } = await supabase
      .from("invoices")
      .select("user_id, email, description")
      .eq("id", invoiceId)
      .maybeSingle();
    if (invoiceReadError) throw new Error(`Invoice payment read failed: ${invoiceReadError.message}`);
    paymentDescription = invoice?.description || "Invoice payment";
    recipient = invoice?.email || recipient;
    userId = invoice?.user_id || null;
    const { error } = await supabase
      .from("invoices")
      .update({ status: "paid", payment_status: "paid", stripe_payment_intent_id: providerReference })
      .eq("id", invoiceId);
    if (error) throw new Error(`Invoice payment update failed: ${error.message}`);
  }

  if (!consultationId && !invoiceId) return;

  const { error: paymentError } = await supabase.from("payment_history").upsert(
    {
      user_id: userId,
      invoice_id: invoiceId || null,
      consultation_id: consultationId || null,
      amount,
      currency,
      status: "paid",
      provider_reference: providerReference,
    },
    { onConflict: "provider_reference" },
  );
  if (paymentError) throw new Error(`Payment history write failed: ${paymentError.message}`);

  if (recipient) {
    await sendJayMailEvent({
      event: "payment.received",
      to: recipient,
      variables: { amount, currency, reference: providerReference, description: paymentDescription },
      idempotencyKey: jayMailIdempotency.paymentReceived(providerReference),
    });
  }
}

async function updateUnpaidCheckout(session: Stripe.Checkout.Session, status: "failed" | "cancelled") {
  const supabase = createSupabaseAdminClient();
  const bookingId = session.metadata?.bookingId;
  const invoiceId = session.metadata?.invoiceId;
  if (bookingId) {
    await supabase.from("flight_bookings").update({ status, payment_status: status === "failed" ? "failed" : "pending", booking_status: "payment_pending" }).eq("id", bookingId)
      .in("status", ["draft", "payment_pending", "payment_processing"]);
  }
  if (invoiceId) {
    await supabase.from("invoices").update({ status: status === "cancelled" ? "void" : "payment_failed", payment_status: status === "failed" ? "failed" : "pending", invoice_status: status === "cancelled" ? "void" : "draft" }).eq("id", invoiceId)
      .in("status", ["open", "payment_pending"]);
  }
}

async function reconcileRefund(refund: Stripe.Refund) {
  if (!stripe) throw new Error("Stripe is not configured.");
  const intentId = typeof refund.payment_intent === "string" ? refund.payment_intent : refund.payment_intent?.id;
  const chargeId = typeof refund.charge === "string" ? refund.charge : refund.charge?.id;
  if (!intentId || !chargeId) return;
  const charge = await stripe.charges.retrieve(chargeId, { expand: ["refunds"] });
  const succeededMinor = charge.refunds?.data.filter((item) => item.status === "succeeded").reduce((sum, item) => sum + item.amount, 0) || 0;
  const supabase = createSupabaseAdminClient();
  const { data: payment } = await supabase.from("payments").select("id, invoice_id, flight_booking_id, amount, amount_minor, currency")
    .eq("stripe_payment_intent_id", intentId).maybeSingle();
  if (!payment) return;
  const refunded = minorToAmount(succeededMinor, payment.currency);
  const full = succeededMinor >= Number(payment.amount_minor);
  const status = full ? "refunded" : succeededMinor > 0 ? "partially_refunded" : "paid";
  await Promise.all([
    supabase.from("payments").update({ status, refunded_amount: refunded, reconciliation_status: "reconciled" }).eq("id", payment.id),
    payment.invoice_id ? supabase.from("invoices").update({ status, payment_status: status, invoice_status: full ? "credited" : "issued", refunded_amount: refunded, reconciliation_status: "reconciled" }).eq("id", payment.invoice_id) : Promise.resolve(),
    payment.flight_booking_id ? supabase.from("flight_bookings").update({ status: full ? "refunded" : status, payment_status: status, ticket_status: full ? "refunded" : undefined, refund_status: status }).eq("id", payment.flight_booking_id) : Promise.resolve(),
  ]);
}

async function reconcileDispute(dispute: Stripe.Dispute) {
  const intentId = typeof dispute.payment_intent === "string" ? dispute.payment_intent : dispute.payment_intent?.id;
  if (!intentId) return;
  const supabase = createSupabaseAdminClient();
  const reconciliation = dispute.status === "won" ? "reconciled" : dispute.status === "lost" ? "dispute_lost" : "disputed";
  const { data: payment } = await supabase.from("payments").select("id, invoice_id").eq("stripe_payment_intent_id", intentId).maybeSingle();
  if (!payment) return;
  await supabase.from("payments").update({ reconciliation_status: reconciliation }).eq("id", payment.id);
  if (payment.invoice_id) await supabase.from("invoices").update({ reconciliation_status: reconciliation }).eq("id", payment.invoice_id);
}

export async function handleStripeWebhook(request: NextRequest) {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ message: "Stripe webhook is not configured." }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ message: "Missing Stripe signature." }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      await request.text(),
      signature,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    return NextResponse.json({ message: "Webhook signature verification failed." }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const { data: claimed, error: claimError } = await supabase.rpc("claim_stripe_webhook_event", {
    p_event_id: event.id,
    p_event_type: event.type,
  });
  if (claimError) throw new Error(`Unable to claim Stripe event: ${claimError.message}`);
  if (!claimed) return NextResponse.json({ received: true, duplicate: true });

  try {
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      const session = event.data.object;
      if (session.mode === "subscription") {
        await reconcileSubscriptionCheckout(event, session);
      } else if (session.payment_status === "paid") {
        if (session.metadata?.type === "flight_booking") {
          await processFlightPayment(event, session);
        } else {
          await processLegacyPayment(session);
        }
      }
    } else if (event.type === "checkout.session.expired") {
      await updateUnpaidCheckout(event.data.object, "cancelled");
    } else if (event.type === "checkout.session.async_payment_failed") {
      await updateUnpaidCheckout(event.data.object, "failed");
    } else if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      await reconcileStripeSubscription(event.data.object, event.id);
    } else if (event.type === "refund.created" || event.type === "refund.updated" || event.type === "refund.failed") {
      await reconcileRefund(event.data.object);
    } else if (event.type === "charge.dispute.created" || event.type === "charge.dispute.updated" || event.type === "charge.dispute.closed") {
      await reconcileDispute(event.data.object);
    }

    await supabase
      .from("stripe_webhook_events")
      .update({ status: "processed", processed_at: new Date().toISOString(), error: null })
      .eq("id", event.id);
    await auditLog({
      action: "stripe_webhook_processed",
      entityTable: "stripe_webhook_events",
      metadata: { eventId: event.id, eventType: event.type },
    });
    return NextResponse.json({ received: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook processing failed.";
    await supabase
      .from("stripe_webhook_events")
      .update({ status: "failed", error: message })
      .eq("id", event.id);
    console.error("Stripe webhook processing failed", { eventId: event.id, message });
    return NextResponse.json({ message: "Webhook processing failed." }, { status: 500 });
  }
}
