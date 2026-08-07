import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { hotelRequestSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const ip = (await headers()).get("x-forwarded-for") || "local";
  if (!rateLimit(`hotel:${ip}`).ok) return NextResponse.json({ message: "Too many requests." }, { status: 429 });

  const parsed = hotelRequestSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Invalid form submission.", errors: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data;

  let hotelRequestId: string | null = null;

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const supabase = createSupabaseAdminClient();
    const { data: created, error } = await supabase
      .from("hotel_requests")
      .insert({
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        destination: data.destination,
        check_in: data.checkIn,
        check_out: data.checkOut,
        guests: data.guests,
        budget: data.budget || null,
        notes: data.notes || null,
        status: "New"
      })
      .select("id")
      .single();
    if (error) return NextResponse.json({ message: error.message }, { status: 500 });
    hotelRequestId = created.id;
  }

  if (hotelRequestId) {
    await sendJayMailEvent({
      event: "hotel.requested",
      to: data.email,
      variables: {
        customerName: data.name,
        requestId: hotelRequestId,
        destination: data.destination,
        checkIn: data.checkIn,
        checkOut: data.checkOut,
        guests: data.guests,
      },
      idempotencyKey: jayMailIdempotency.hotelRequested(hotelRequestId),
    });
  }
  return NextResponse.json({ message: "Hotel inquiry received." });
}
