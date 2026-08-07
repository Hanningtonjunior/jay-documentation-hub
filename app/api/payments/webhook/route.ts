import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { createDuffelOrder } from "@/lib/duffel";


export async function POST(request: NextRequest) {
  if (!stripe) {
    return NextResponse.json(
      { message: "Stripe is not configured." },
      { status: 500 }
    );
  }

  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { message: "Missing Stripe signature." },
      { status: 400 }
    );
  }

  try {
    const body = await request.text();

    const event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );

    if (event.type === "checkout.session.completed") {
  const session = event.data.object as Stripe.Checkout.Session;

  const supabase = createSupabaseAdminClient();

  const { data: invoice } = await supabase
    .from("invoices")
    .select("id, metadata")
    .eq("stripe_checkout_session_id", session.id)
    .single();

  await supabase
    .from("invoices")
    .update({
      status: "paid",
      stripe_payment_intent_id:
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : null,
    })
    .eq("stripe_checkout_session_id", session.id);

  if (invoice?.metadata) {
    const { offerId, passengers } = invoice.metadata as {
      offerId?: string;
      passengers?: unknown[];
    };

    if (offerId && passengers?.length) {
  const order = await createDuffelOrder({
    selected_offers: [offerId],
    passengers,
  });

  await supabase
    .from("duffel_orders")
    .insert({
      invoice_id: invoice.id,
      user_id: session.metadata?.userId ?? null,
      duffel_order_id: order.data.id,
      status: order.data.status,
      passenger_payload: passengers,
      raw_order: order.data,
    });

  await supabase
    .from("invoices")
    .update({
      status: "ticketed",
    })
    .eq("id", invoice.id);
}
  }
}

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { message: "Webhook verification failed." },
      { status: 400 }
    );
  }
}