import "server-only";

import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { fulfillFlightBooking } from "@/lib/flight-bookings";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { auditLog } from "@/lib/logging";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { stripe } from "@/lib/stripe";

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
    .select("customer_email, customer_amount, currency, invoice_id")
    .eq("id", bookingId)
    .single();
  if (readError || !booking) throw new Error("Recorded flight booking could not be reloaded.");

  await sendJayMailEvent({
    event: "payment.received",
    to: booking.customer_email,
    variables: {
      amount: Number(booking.customer_amount),
      currency: booking.currency,
      reference: intentId || session.id,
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
      .update({ status: "paid", stripe_payment_intent_id: providerReference })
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
  const { data: existingEvent } = await supabase
    .from("stripe_webhook_events")
    .select("status")
    .eq("id", event.id)
    .maybeSingle();
  if (existingEvent?.status === "processed") {
    return NextResponse.json({ received: true, duplicate: true });
  }

  await supabase.from("stripe_webhook_events").upsert(
    { id: event.id, type: event.type, status: "processing", error: null },
    { onConflict: "id" },
  );

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      if (session.payment_status === "paid") {
        if (session.metadata?.type === "flight_booking") {
          await processFlightPayment(event, session);
        } else {
          await processLegacyPayment(session);
        }
      }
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
