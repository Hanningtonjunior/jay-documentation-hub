import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { stripe } from "@/lib/stripe";
import { siteUrl } from "@/lib/utils";
import { consultationSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const ip = (await headers()).get("x-forwarded-for") || "local";
  if (!rateLimit(`consultation:${ip}`).ok) {
    return NextResponse.json({ message: "Too many requests. Please try again shortly." }, { status: 429 });
  }

  const parsed = consultationSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid form submission.", errors: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  let consultationId: string | null = null;

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const supabase = createSupabaseAdminClient();
    const { data: created, error } = await supabase
      .from("consultations")
      .insert({
        name: data.name,
        email: data.email,
        phone: data.phone,
        topic: data.topic,
        preferred_date: data.preferredDate,
        notes: data.notes || null,
        payment_status: "pending",
        status: "New"
      })
      .select("id")
      .single();
    if (error) return NextResponse.json({ message: error.message }, { status: 500 });
    consultationId = created.id;
  }

  if (consultationId) {
    await sendJayMailEvent({
      event: "consultation.requested",
      to: data.email,
      variables: {
        customerName: data.name,
        requestId: consultationId,
        topic: data.topic,
        preferredDate: data.preferredDate,
      },
      idempotencyKey: jayMailIdempotency.consultationRequested(consultationId),
    });
  }

  if (stripe && process.env.CONSULTATION_PRICE_ID) {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: process.env.CONSULTATION_PRICE_ID, quantity: 1 }],
      customer_email: data.email,
      metadata: { consultationId: consultationId || "unconfigured-supabase" },
      success_url: siteUrl("/consultation?success=true"),
      cancel_url: siteUrl("/consultation?canceled=true")
    });
    return NextResponse.json({ url: session.url });
  }

  return NextResponse.json({ message: "Consultation request received. Stripe is not configured yet." });
}
