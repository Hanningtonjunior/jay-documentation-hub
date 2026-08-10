import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { flightRequestSchema } from "@/lib/validations";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const ip = (await headers()).get("x-forwarded-for") || "local";
  if (!rateLimit(`flight:${ip}`).ok) {
    return NextResponse.json({ message: "Too many requests. Please try again shortly." }, { status: 429 });
  }

  const parsed = flightRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid form submission.", errors: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  const user = await getCurrentUser();
  const payload = {
    user_id: user?.id || null,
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

  const supabase = createSupabaseAdminClient();
  const { data: created, error } = await supabase
    .from("flight_requests")
    .insert(payload)
    .select("id")
    .single();
  if (error) return NextResponse.json({ message: "Flight request could not be saved. Please try again." }, { status: 503 });

  await sendJayMailEvent({
      event: "flight.requested",
      to: data.email,
      variables: {
        customerName: `${data.firstName} ${data.lastName}`.trim(),
        requestId: created.id,
        departureCity: data.departureCity,
        destinationCity: data.destinationCity,
        travelDate: data.travelDate,
        returnDate: data.returnDate || undefined,
        passengers: data.passengers,
      },
      idempotencyKey: jayMailIdempotency.flightRequested(created.id),
    });
  return NextResponse.json({ message: "Flight request received." });
}
