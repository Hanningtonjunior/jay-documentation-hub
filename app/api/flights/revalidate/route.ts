import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getDuffelOffer, updateDuffelOfferPassenger } from "@/lib/duffel";
import {
  buildDuffelPassengers,
  checkoutPassengerSchema,
  summarizeItinerary,
} from "@/lib/flight-bookings";
import { calculateAuthoritativeFlightPrice } from "@/lib/flight-pricing";
import { minorToAmount } from "@/lib/flight-money";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const schema = z.object({
  offerId: z.string().regex(/^off_[A-Za-z0-9]+$/),
  serviceIds: z.array(z.string().regex(/^(?:ase|aso|ser)_[A-Za-z0-9]+$/)).max(30).default([]),
  passengers: z.array(checkoutPassengerSchema).min(1).max(9),
  expectedTotalMinor: z.number().int().nonnegative().optional(),
});

export async function POST(request: NextRequest) {
  try {
    if (!hasValidOrigin(request)) {
      return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
    }
    const user = await requireUser();
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!rateLimit(`duffel-revalidate:${ip}:${user.id}`).ok) {
      return NextResponse.json({ message: "Too many requests." }, { status: 429 });
    }

    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ message: "Valid fare and extras are required." }, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();
    const { data: storedOffer, error: readError } = await supabase
      .from("duffel_offers")
      .select("id, duffel_offer_id")
      .eq("duffel_offer_id", parsed.data.offerId)
      .maybeSingle();
    if (readError) throw new Error("Unable to load the selected fare.");
    if (!storedOffer) {
      return NextResponse.json({ message: "The selected fare is no longer available." }, { status: 404 });
    }

    let offer = await getDuffelOffer(parsed.data.offerId, true);
    if (offer.id !== parsed.data.offerId) throw new Error("Duffel returned a different offer.");
    if (typeof offer.expires_at === "string" && Date.parse(offer.expires_at) <= Date.now()) {
      return NextResponse.json({ status: "expired", message: "This fare has expired. Search again." }, { status: 409 });
    }

    const mappedPassengers = buildDuffelPassengers(offer, parsed.data.passengers);
    const loyaltyUpdates = mappedPassengers.filter((passenger) =>
      Array.isArray(passenger.loyalty_programme_accounts) &&
      passenger.loyalty_programme_accounts.length > 0
    );
    if (loyaltyUpdates.length) {
      await Promise.all(loyaltyUpdates.map((passenger) =>
        updateDuffelOfferPassenger(parsed.data.offerId, passenger.id, {
          loyalty_programme_accounts: passenger.loyalty_programme_accounts,
        })
      ));
      offer = await getDuffelOffer(parsed.data.offerId, true);
    }

    const calculation = calculateAuthoritativeFlightPrice(offer, parsed.data.serviceIds);
    const itinerary = summarizeItinerary(offer);
    const { error: updateError } = await supabase
      .from("duffel_offers")
      .update({
        airline: itinerary.airline,
        total_amount: minorToAmount(
          calculation.internalSnapshot.supplierOfferMinor,
          calculation.currency,
        ),
        currency: calculation.currency,
        raw_offer: offer,
        expires_at: calculation.expiresAt,
      })
      .eq("id", storedOffer.id);
    if (updateError) throw new Error("Unable to refresh the selected fare.");

    const changed = parsed.data.expectedTotalMinor != null &&
      parsed.data.expectedTotalMinor !== calculation.customerSnapshot.finalTotalMinor;

    return NextResponse.json({
      status: changed ? "price_changed" : "confirmation_required",
      calculationKey: calculation.calculationKey,
      price: calculation.customerSnapshot,
      expiresAt: calculation.expiresAt,
    });
  } catch (error) {
    const unauthorized = error instanceof Error && error.message === "Unauthorized";
    console.error("Duffel fare validation failed", {
      code: unauthorized ? "unauthorized" : "provider_validation_failed",
    });
    return NextResponse.json(
      { message: unauthorized ? "Authentication required." : "Unable to validate this fare right now." },
      { status: unauthorized ? 401 : 502 },
    );
  }
}
