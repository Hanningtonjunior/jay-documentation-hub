import { NextRequest, NextResponse } from "next/server";
import { createDuffelOfferRequest } from "@/lib/duffel";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { flightSearchSchema } from "@/lib/validations";

type DuffelOffer = {
  id: string;
  total_amount?: string;
  total_currency?: string;
  owner?: { name?: string };
  expires_at?: string;
};

export async function POST(request: NextRequest) {
  if (
    process.env.NODE_ENV === "production" &&
    !hasValidOrigin(request)
  ) {
    return NextResponse.json(
      { message: "Invalid request origin." },
      { status: 403 }
    );
  }

  const ip = request.headers.get("x-forwarded-for") || "local";

const body = await request.json();

if (body.revalidate && body.offerId) {
  const supabase = createSupabaseAdminClient();

  const { data: offer } = await supabase
    .from("duffel_offers")
    .select("raw_offer")
    .eq("duffel_offer_id", body.offerId)
    .single();

  if (!offer) {
    return NextResponse.json(
      { message: "Offer not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    offer: offer.raw_offer,
    live: true,
  });
}
  if (!rateLimit(`duffel-offers:${ip}`).ok) {
    return NextResponse.json(
      { message: "Too many requests." },
      { status: 429 }
    );
  }

  const parsed = flightSearchSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Invalid flight search.",
        errors: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  const adults = data.adults ?? 1;
const children = data.children ?? 0;

const passengers = [
  ...Array.from({ length: adults }, () => ({
    type: "adult" as const,
  })),
  ...Array.from({ length: children }, () => ({
    type: "child" as const,
  })),
];

  if (!data.origin || !data.destination || !data.departureDate) {
  return NextResponse.json(
    { message: "Missing required search fields." },
    { status: 400 }
  );
}

const slices = [
  {
    origin: data.origin,
    destination: data.destination,
    departure_date: data.departureDate,
  },
];

  if (
    data.tripType === "round_trip" &&
    data.returnDate
  ) {
    slices.push({
      origin: data.destination,
      destination: data.origin,
      departure_date: data.returnDate,
    });
  }

  const result = await createDuffelOfferRequest({
    slices,
    passengers,
    cabin_class: data.cabinClass,
  });

  let quoteId: string | null = null;

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const supabase = createSupabaseAdminClient();

    const { data: quote } = await supabase
      .from("duffel_quotes")
      .insert({
        search_payload: data,
      })
      .select("id")
      .single();

    quoteId = quote?.id || null;

    const offers = ((result.data.offers || []) as DuffelOffer[]).map(
      (offer) => ({
        quote_id: quoteId,
        duffel_offer_id: offer.id,
        airline: offer.owner?.name || "Unknown airline",
        total_amount: Number(offer.total_amount || 0),
        currency: offer.total_currency || "USD",
        cabin_class: data.cabinClass,
        raw_offer: offer,
        expires_at: offer.expires_at || null,
      })
    );

    if (offers.length) {
      await supabase
        .from("duffel_offers")
        .insert(offers);
    }
  }

  const markupPercent = 3;

  const markedOffers = (
  (result.data.offers || []) as DuffelOffer[]
).map((offer) => {
  const originalPrice = Number(offer.total_amount || 0);

  return {
    ...offer,

    // Keep the entire original Duffel offer
    raw_offer: offer,

    original_amount: originalPrice,

    total_amount: (
      originalPrice *
      (1 + markupPercent / 100)
    ).toFixed(2),

    markup_percent: markupPercent,
  };
});

  return NextResponse.json({
    quoteId,
    live: result.live,
    offers: markedOffers,
    raw: result.data,
  });
}
