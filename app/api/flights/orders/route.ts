import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createDuffelOrder } from "@/lib/duffel";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";

const orderSchema = z.object({
  quoteId: z.string().uuid().optional(),

  offer: z.any(),

  offerId: z.string().min(3),

  amount: z.string(),

  currency: z.string(),

  passengers: z.array(z.record(z.unknown())).min(1),
});

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) {
    return NextResponse.json(
      { message: "Invalid request origin." },
      { status: 403 }
    );
  }

  const user = await requireUser();

  const ip =
    request.headers.get("x-forwarded-for") || "local";

  if (!rateLimit(`duffel-orders:${ip}:${user.id}`).ok) {
    return NextResponse.json(
      { message: "Too many requests." },
      { status: 429 }
    );
  }

  const parsed = orderSchema.safeParse(
    await request.json()
  );

 if (!parsed.success) {
  console.log(
    JSON.stringify(parsed.error.flatten(), null, 2)
  );

  return NextResponse.json(
    {
      message: "Invalid order payload.",
      errors: parsed.error.flatten(),
    },
    { status: 400 }
  );
}

  const payload = parsed.data;
  const passengers = payload.passengers as Array<{
    passengerType?: string;
    title?: string;
    firstName?: string;
    lastName?: string;
    dateOfBirth?: string;
    gender?: string;
    contactEmail?: string;
    contactPhone?: string;
  }>;
  const offer = payload.offer as {
    id?: string;
    passengers: Array<{ id: string }>;
  };

  const mappedPassengers = passengers.map(
    (p, index) => ({
      id: offer.passengers[index].id,

      type:
        (p.passengerType || "Adult").toLowerCase() ===
        "child"
          ? "child"
          : "adult",

      title: p.title,

      given_name: p.firstName,

      family_name: p.lastName,

      born_on: p.dateOfBirth,

      gender:
  p.gender === "Male"
    ? "m"
    : "f",

      email: p.contactEmail,

      phone_number: p.contactPhone,
    })
  );
console.log("Offer ID:", payload.offerId);

console.log(
  "Offer passenger IDs:",
  offer.passengers.map((passenger) => passenger.id)
);
console.log("Offer object ID:", offer.id);
  const duffelPayload = {
  type: "instant",

  selected_offers: [payload.offerId],

  passengers: mappedPassengers,

  payments: [
    {
      type: "balance",
      amount: payload.amount,
      currency: payload.currency,
    },
  ],
};

console.log(
  JSON.stringify(duffelPayload, null, 2)
);

const result = await createDuffelOrder(duffelPayload);

  const supabase = createSupabaseAdminClient();

  const { error: flightBookingError } = await supabase.from("flight_bookings").insert({
    user_id: user.id,
    duffel_order_id: result.data.id,
    airline_order_status: result.data.status,
    offer_id: payload.offerId,
    passengers: payload.passengers,
    raw_order: result.data,
  });

  let duffelOrderError: { message?: string } | null = null;

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const { error } = await supabase.from("duffel_orders").insert({
      user_id: user.id,
      quote_id: payload.quoteId || null,
      duffel_order_id: result.data.id,
      status: result.data.status || "created",
      passenger_payload: payload.passengers,
      raw_order: result.data,
    });
    duffelOrderError = error;
  }

  const orderPersisted = !flightBookingError ||
    Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY && !duffelOrderError);

  if (!orderPersisted) {
    console.error("[jay-mail] Flight booking email skipped because the order was not persisted");
  }

  if (user.email && orderPersisted) {
    await sendJayMailEvent({
      event: "flight.booked",
      to: user.email,
      variables: {
        bookingId: result.data.id,
        orderId: result.data.id,
        status: result.data.status || "created",
        amount: payload.amount,
        currency: payload.currency,
      },
      idempotencyKey: jayMailIdempotency.flightBooked(result.data.id),
    });
  }

  return NextResponse.json({
    live: result.live,
    order: result.data,
  });
}
