import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { flightRequestSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const ip = (await headers()).get("x-forwarded-for") || "local";
  if (!rateLimit(`flight:${ip}`).ok) {
    return NextResponse.json({ message: "Too many requests. Please try again shortly." }, { status: 429 });
  }

  const parsed = flightRequestSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid form submission.", errors: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  const payload = {
    first_name: data.firstName,
    last_name: data.lastName,
    email: data.email,
    phone: data.phone,
    departure_city: data.departureCity,
    destination_city: data.destinationCity,
    travel_date: data.travelDate,
    return_date: data.returnDate || null,
    passengers: data.passengers,
    notes: data.notes || null,
    status: "New"
  };

  let flightRequestId: string | null = null;

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const supabase = createSupabaseAdminClient();
    const { data: created, error } = await supabase
      .from("flight_requests")
      .insert(payload)
      .select("id")
      .single();
    if (error) return NextResponse.json({ message: error.message }, { status: 500 });
    flightRequestId = created.id;
  }

  if (flightRequestId) {
    await sendJayMailEvent({
      event: "flight.requested",
      to: data.email,
      variables: {
        customerName: `${data.firstName} ${data.lastName}`.trim(),
        requestId: flightRequestId,
        departureCity: data.departureCity,
        destinationCity: data.destinationCity,
        travelDate: data.travelDate,
        returnDate: data.returnDate || undefined,
        passengers: data.passengers,
      },
      idempotencyKey: jayMailIdempotency.flightRequested(flightRequestId),
    });
  }
  return NextResponse.json({ message: "Flight request received." });
}
