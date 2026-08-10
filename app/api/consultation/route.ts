import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { stripe } from "@/lib/stripe";
import { siteUrl } from "@/lib/utils";
import { consultationSchema } from "@/lib/validations";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const ip = (await headers()).get("x-forwarded-for") || "local";
  if (!rateLimit(`consultation:${ip}`).ok) {
    return NextResponse.json({ message: "Too many requests. Please try again shortly." }, { status: 429 });
  }

  const parsed = consultationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid form submission.", errors: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  const user = await getCurrentUser();
  const supabase = createSupabaseAdminClient();
  const { data: created, error } = await supabase
    .from("consultations")
    .insert({
        user_id: user?.id || null,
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
  if (error) return NextResponse.json({ message: "Consultation request could not be saved. Please try again." }, { status: 503 });
  const consultationId = created.id;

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

  if (stripe && process.env.CONSULTATION_PRICE_ID) {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: process.env.CONSULTATION_PRICE_ID, quantity: 1 }],
      customer_email: data.email,
      metadata: { consultationId },
      success_url: siteUrl("/consultation?success=true"),
      cancel_url: siteUrl("/consultation?canceled=true")
    });
    return NextResponse.json({ url: session.url });
  }

  return NextResponse.json({ message: "Consultation request received. The team will confirm next steps." });
}
