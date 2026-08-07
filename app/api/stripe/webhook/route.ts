import { NextRequest, NextResponse } from "next/server";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { stripe } from "@/lib/stripe";

export async function POST(request: NextRequest) {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ message: "Stripe webhook is not configured." }, { status: 400 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ message: "Missing signature." }, { status: 400 });

  const body = await request.text();
  const event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET);

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const consultationId = session.metadata?.consultationId;
    const invoiceId = session.metadata?.invoiceId;
    const providerReference = session.payment_intent?.toString() || session.id;
    const amount = Number(session.amount_total || 0) / 100;
    const currency = session.currency || "usd";
    let paymentRecorded = false;
    let paymentDescription = "Stripe payment";
    let recipient = session.customer_details?.email || session.customer_email || null;

    if (consultationId && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const supabase = createSupabaseAdminClient();
      paymentDescription = "Consultation payment";
      await supabase
        .from("consultations")
        .update({ payment_status: "paid", stripe_session_id: session.id })
        .eq("id", consultationId);
      const { data: existing } = await supabase
        .from("payment_history")
        .select("id")
        .eq("provider_reference", providerReference)
        .maybeSingle();
      if (existing) {
        paymentRecorded = true;
      } else {
        const { data: payment } = await supabase
          .from("payment_history")
          .insert({
            consultation_id: consultationId,
            amount,
            currency,
            status: "paid",
            provider_reference: providerReference
          })
          .select("id")
          .single();
        paymentRecorded = Boolean(payment?.id);
      }
    }
    if (invoiceId && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const supabase = createSupabaseAdminClient();
      const { data: invoice } = await supabase
        .from("invoices")
        .select("user_id, email, description")
        .eq("id", invoiceId)
        .maybeSingle();
      paymentDescription = invoice?.description || "Invoice payment";
      recipient = invoice?.email || recipient;
      await supabase
        .from("invoices")
        .update({ status: "paid", stripe_payment_intent_id: providerReference })
        .eq("id", invoiceId);
      const { data: existing } = await supabase
        .from("payment_history")
        .select("id")
        .eq("provider_reference", providerReference)
        .maybeSingle();
      if (existing) {
        paymentRecorded = true;
      } else {
        const { data: payment } = await supabase
          .from("payment_history")
          .insert({
            user_id: invoice?.user_id || null,
            invoice_id: invoiceId,
            amount,
            currency,
            status: "paid",
            provider_reference: providerReference
          })
          .select("id")
          .single();
        paymentRecorded = Boolean(payment?.id);
      }
    }

    if (paymentRecorded && recipient) {
      await sendJayMailEvent({
        event: "payment.received",
        to: recipient,
        variables: {
          amount,
          currency,
          reference: providerReference,
          description: paymentDescription,
        },
        idempotencyKey: jayMailIdempotency.paymentReceived(providerReference),
      });
    }
  }

  return NextResponse.json({ received: true });
}
