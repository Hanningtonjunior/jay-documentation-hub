import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { sendInvoiceEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { stripe } from "@/lib/stripe";
import { siteUrl } from "@/lib/utils";

const paymentSchema = z.object({
  offerId: z.string().optional(),

  passengers: z
    .array(z.record(z.unknown()))
    .default([]),

  description: z.string().min(3),

  amount: z.coerce.number().min(1),

  currency: z.string().default("usd"),
});

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const user = await requireUser();
  const ip = request.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`payment:${ip}:${user.id}`).ok) return NextResponse.json({ message: "Too many requests." }, { status: 429 });
  const parsed = paymentSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Invalid payment request." }, { status: 400 });
  if (!stripe) return NextResponse.json({ message: "Stripe is not configured." }, { status: 400 });

  const data = parsed.data;
  const supabase = createSupabaseAdminClient();
  const { data: invoice, error } = await supabase
    .from("invoices")
    .insert({
      user_id: user.id,
      email: user.email,
      description: data.description,
      amount: data.amount,
      currency: data.currency.toLowerCase(),
      status: "open"
    })
    .select("id")
    .single();
  if (error) return NextResponse.json({ message: error.message }, { status: 500 });

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: user.email || undefined,
    line_items: [
      {
        price_data: {
          currency: data.currency.toLowerCase(),
          product_data: { name: data.description },
          unit_amount: Math.round(data.amount * 100)
        },
        quantity: 1
      }
    ],
    metadata: {
  invoiceId: invoice.id,
  offerId: data.offerId ?? "",
  userId: user.id,
  passengerCount: String(data.passengers.length),
  type: "flight_booking",
},

success_url: siteUrl(
  "/payment/success?session_id={CHECKOUT_SESSION_ID}"
),

cancel_url: siteUrl("/checkout?payment=cancelled"),
  });
  await supabase
  .from("invoices")
  .update({
    stripe_checkout_session_id: session.id,
    metadata: {
      offerId: data.offerId,
      passengers: data.passengers,
    },
  })
  .eq("id", invoice.id);
  if (user.email) {
    await sendInvoiceEmail(
      user.email,
      data.description,
      data.amount,
      data.currency,
      invoice.id,
      session.url,
    );
  }
  return NextResponse.json({ url: session.url });
}
