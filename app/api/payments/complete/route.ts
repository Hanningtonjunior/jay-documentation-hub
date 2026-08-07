import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { createSupabaseAdminClient } from "@/lib/supabase";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const sessionId = isRecord(body) && typeof body.sessionId === "string"
      ? body.sessionId.trim()
      : "";

    if (!sessionId) {
      return NextResponse.json(
        { message: "Missing session ID." },
        { status: 400 },
      );
    }

    if (!stripe) {
      return NextResponse.json(
        { message: "Stripe is not configured." },
        { status: 500 },
      );
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== "paid") {
      return NextResponse.json(
        { message: "Payment not completed." },
        { status: 400 },
      );
    }

    const invoiceId = session.metadata?.invoiceId?.trim();
    const offerId = session.metadata?.offerId?.trim();

    if (!invoiceId || !offerId) {
      return NextResponse.json(
        { message: "Payment session metadata is incomplete." },
        { status: 400 },
      );
    }

    const supabase = createSupabaseAdminClient();
    const { error } = await supabase
      .from("invoices")
      .update({
        status: "paid",
        stripe_payment_intent_id:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : null,
      })
      .eq("id", invoiceId)
      .eq("stripe_checkout_session_id", session.id);

    if (error) {
      console.error("Payment invoice update failed", { invoiceId, code: error.code });
      return NextResponse.json(
        { message: "Payment verification could not be recorded." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      next: "/api/flights/orders",
      offerId,
      invoiceId,
    });
  } catch (error) {
    console.error("Payment verification failed", error);

    return NextResponse.json(
      { message: "Payment verification failed." },
      { status: 500 },
    );
  }
}
