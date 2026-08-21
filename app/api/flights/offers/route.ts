import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createDuffelOfferRequest } from "@/lib/duffel";
import { calculateFlightPrice, summarizeItinerary } from "@/lib/flight-bookings";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { flightSearchSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

type DuffelOffer = Record<string, unknown> & {
  id: string;
  total_amount?: string;
  total_currency?: string;
  expires_at?: string;
};

function isDuffelOffer(value: unknown): value is DuffelOffer {
  return typeof value === "object" && value !== null && typeof (value as { id?: unknown }).id === "string";
}

export async function POST(request: NextRequest) {
  try {
    if (!hasValidOrigin(request)) {
      return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
    }

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!rateLimit(`duffel-offers:${ip}`).ok) {
      return NextResponse.json({ message: "Too many requests." }, { status: 429 });
    }

    const parsed = flightSearchSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success || parsed.data.revalidate) {
      return NextResponse.json(
        { message: "Invalid flight search.", errors: parsed.success ? undefined : parsed.error.flatten() },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const adults = data.adults ?? 1;
    const children = data.children ?? 0;
    const passengers = [
      ...Array.from({ length: adults }, () => ({ type: "adult" as const })),
      ...Array.from({ length: children }, () => ({ type: "child" as const })),
    ];
    const slices = [
      {
        origin: data.origin!,
        destination: data.destination!,
        departure_date: data.departureDate!,
      },
    ];
    if (data.tripType === "round_trip" && data.returnDate) {
      slices.push({
        origin: data.destination!,
        destination: data.origin!,
        departure_date: data.returnDate,
      });
    }

    const result = await createDuffelOfferRequest({
      slices,
      passengers,
      cabin_class: data.cabinClass,
    });
    const offers = (Array.isArray(result.data.offers) ? result.data.offers : []).filter(isDuffelOffer);
    const user = await getCurrentUser();
    const supabase = createSupabaseAdminClient();
    const { data: quote, error: quoteError } = await supabase
      .from("duffel_quotes")
      .insert({ user_id: user?.id || null, search_payload: data })
      .select("id")
      .single();
    if (quoteError || !quote) {
      throw new Error(`Unable to persist Duffel quote: ${quoteError?.message || "unknown error"}`);
    }

    const persistedOffers = offers.map((offer) => {
      const supplierAmount = Number(offer.total_amount);
      if (!Number.isFinite(supplierAmount) || supplierAmount <= 0) {
        throw new Error(`Duffel offer ${offer.id} has an invalid amount.`);
      }
      const itinerary = summarizeItinerary(offer);
      return {
        quote_id: quote.id,
        duffel_offer_id: offer.id,
        airline: itinerary.airline,
        total_amount: supplierAmount,
        currency: String(offer.total_currency || "").toUpperCase(),
        cabin_class: data.cabinClass,
        raw_offer: offer,
        expires_at: offer.expires_at || null,
      };
    });

    if (persistedOffers.length) {
      const { error: offersError } = await supabase
        .from("duffel_offers")
        .upsert(persistedOffers, { onConflict: "duffel_offer_id" });
      if (offersError) throw new Error(`Unable to persist Duffel offers: ${offersError.message}`);
    }

    const customerOffers = offers.map((offer) => {
      const currency = String(offer.total_currency || "").toUpperCase();
      const price = calculateFlightPrice(String(offer.total_amount || ""), process.env, currency);
      return {
        id: offer.id,
        owner: offer.owner,
        slices: offer.slices,
        passengers: offer.passengers,
        expires_at: offer.expires_at,
        conditions: offer.conditions,
        payment_requirements: offer.payment_requirements,
        total_amount: price.customerAmount.toFixed(2),
        total_currency: currency,
      };
    });

    return NextResponse.json({ quoteId: quote.id, live: result.live, offers: customerOffers });
  } catch (error) {
    console.error("Duffel flight search failed", {
      message: error instanceof Error ? error.message : "Unknown search error",
    });
    return NextResponse.json({ message: "Unable to search flights right now." }, { status: 502 });
  }
}
