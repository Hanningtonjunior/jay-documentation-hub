import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { stripe } from "@/lib/stripe";
import { handleStripeWebhook } from "@/lib/stripe-webhooks";

export const dynamic = "force-dynamic";

const schema = z.object({
  action: z.enum(["ensure", "replay"]),
  sessionId: z.string().regex(/^cs_test_[A-Za-z0-9]+$/),
});

function responseBody(value: unknown) {
  return typeof value === "object" && value !== null
    ? value as Record<string, unknown>
    : {};
}

export async function POST(request: NextRequest) {
  try {
    if (process.env.DEPLOYMENT_ENV !== "staging") {
      return NextResponse.json({ message: "Not found." }, { status: 404 });
    }

    const user = await requireAdmin();
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { message: "A valid staging test session and action are required." },
        { status: 400 },
      );
    }
    if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
      return NextResponse.json(
        { message: "Stripe staging acceptance is not configured." },
        { status: 503 },
      );
    }

    const supabase = createSupabaseAdminClient();
    const { data: booking, error: bookingError } = await supabase
      .from("flight_bookings")
      .select("id, user_id, stripe_session_id, payment_status, booking_status, duffel_order_id")
      .eq("stripe_session_id", parsed.data.sessionId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (bookingError) throw new Error("Unable to inspect the staging booking.");
    if (!booking) {
      return NextResponse.json({ message: "Staging booking not found." }, { status: 404 });
    }

    const session = await stripe.checkout.sessions.retrieve(parsed.data.sessionId);
    if (
      session.livemode ||
      session.payment_status !== "paid" ||
      session.metadata?.type !== "flight_booking" ||
      session.metadata?.bookingId !== booking.id ||
      session.metadata?.userId !== user.id
    ) {
      return NextResponse.json(
        { message: "The Stripe test payment is not ready for acceptance processing." },
        { status: 409 },
      );
    }

    const events = await stripe.events.list({
      type: "checkout.session.completed",
      created: { gte: Math.max(0, session.created - 300) },
      limit: 100,
    });
    const event = events.data.find((candidate) => {
      const object = candidate.data.object as { id?: unknown };
      return !candidate.livemode && object.id === parsed.data.sessionId;
    });
    if (!event) {
      return NextResponse.json(
        { message: "The genuine Stripe test event is not available yet." },
        { status: 409 },
      );
    }

    const { data: existingEvent, error: eventError } = await supabase
      .from("stripe_webhook_events")
      .select("id, status")
      .eq("id", event.id)
      .maybeSingle();
    if (eventError) throw new Error("Unable to inspect the Stripe event ledger.");
    if (existingEvent?.status === "failed") {
      return NextResponse.json(
        { message: "The Stripe event failed previously and must not be retried automatically." },
        { status: 409 },
      );
    }
    if (existingEvent && existingEvent.status !== "processed") {
      return NextResponse.json(
        { message: "The Stripe event outcome is not final and must not be retried." },
        { status: 409 },
      );
    }

    if (parsed.data.action === "ensure" && existingEvent?.status === "processed") {
      return NextResponse.json({
        received: true,
        duplicate: true,
        alreadyProcessed: true,
        eventId: event.id,
        livemode: false,
        paymentStatus: session.payment_status,
      });
    }

    if (
      parsed.data.action === "replay" &&
      (existingEvent?.status !== "processed" ||
        booking.payment_status !== "paid" ||
        booking.booking_status !== "booked" ||
        !booking.duffel_order_id)
    ) {
      return NextResponse.json(
        { message: "Replay is allowed only after payment and booking are durable." },
        { status: 409 },
      );
    }

    const payload = JSON.stringify(event);
    const signature = stripe.webhooks.generateTestHeaderString({
      payload,
      secret: process.env.STRIPE_WEBHOOK_SECRET,
    });
    const webhookRequest = new NextRequest(
      new URL("/api/stripe/webhook", request.url),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "stripe-signature": signature,
        },
        body: payload,
      },
    );
    const webhookResponse = await handleStripeWebhook(webhookRequest);
    const webhookBody = responseBody(await webhookResponse.json().catch(() => null));

    return NextResponse.json(
      {
        received: webhookBody.received === true,
        duplicate: webhookBody.duplicate === true,
        eventId: event.id,
        livemode: false,
        paymentStatus: session.payment_status,
      },
      { status: webhookResponse.status },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Staging acceptance failed.";
    const status = message === "Unauthorized" ? 401 : message === "Forbidden" ? 403 : 500;
    return NextResponse.json(
      { message: status === 500 ? "Unable to process staging acceptance." : message },
      { status },
    );
  }
}
