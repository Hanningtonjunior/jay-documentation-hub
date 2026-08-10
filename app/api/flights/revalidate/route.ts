import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getDuffelOffer } from "@/lib/duffel";
import { calculateFlightPrice, summarizeItinerary } from "@/lib/flight-bookings";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const schema = z.object({ offerId: z.string().regex(/^off_[A-Za-z0-9]+$/) });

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
      return NextResponse.json({ message: "A valid offer ID is required." }, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();
    const { data: storedOffer, error: readError } = await supabase
      .from("duffel_offers")
      .select("*")
      .eq("duffel_offer_id", parsed.data.offerId)
      .maybeSingle();
    if (readError) throw new Error(readError.message);
    if (!storedOffer) {
      return NextResponse.json({ message: "Offer not found." }, { status: 404 });
    }

    const offer = await getDuffelOffer(parsed.data.offerId, true);
    if (typeof offer.expires_at === "string" && Date.parse(offer.expires_at) <= Date.now()) {
      return NextResponse.json({ status: "expired", message: "This fare has expired." });
    }

    const oldSupplier = Number(storedOffer.total_amount);
    const newSupplier = Number(offer.total_amount);
    if (!Number.isFinite(newSupplier) || newSupplier <= 0) throw new Error("Duffel returned an invalid fare.");
    const oldPrice = calculateFlightPrice(oldSupplier).customerAmount;
    const newPrice = calculateFlightPrice(newSupplier).customerAmount;
    const itinerary = summarizeItinerary(offer);

    const { error: updateError } = await supabase
      .from("duffel_offers")
      .update({
        airline: itinerary.airline,
        total_amount: newSupplier,
        currency: String(offer.total_currency || "").toUpperCase(),
        raw_offer: offer,
        expires_at: typeof offer.expires_at === "string" ? offer.expires_at : null,
      })
      .eq("id", storedOffer.id);
    if (updateError) throw new Error(updateError.message);

    const changed = Math.abs(oldPrice - newPrice) >= 0.005;
    return NextResponse.json({
      status: changed ? "price_changed" : "confirmed",
      oldPrice: oldPrice.toFixed(2),
      newPrice: newPrice.toFixed(2),
      currency: String(offer.total_currency || "").toUpperCase(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to validate fare.";
    console.error("Duffel fare validation failed", { message });
    const status = message === "Unauthorized" ? 401 : 502;
    return NextResponse.json(
      { message: status === 401 ? "Authentication required." : "Unable to validate this fare." },
      { status },
    );
  }
}
