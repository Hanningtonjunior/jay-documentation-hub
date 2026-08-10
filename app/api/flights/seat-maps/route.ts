import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DuffelApiError, getDuffelSeatMaps } from "@/lib/duffel";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const schema = z.object({ offerId: z.string().regex(/^off_[A-Za-z0-9]+$/) });

export async function POST(request: NextRequest) {
  try {
    if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ message: "A valid offer ID is required." }, { status: 400 });
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!rateLimit(`duffel-seat-maps:${ip}`).ok) return NextResponse.json({ message: "Too many requests." }, { status: 429 });

    const supabase = createSupabaseAdminClient();
    const { data: stored } = await supabase
      .from("duffel_offers")
      .select("id")
      .eq("duffel_offer_id", parsed.data.offerId)
      .maybeSingle();
    if (!stored) return NextResponse.json({ message: "Offer not found." }, { status: 404 });

    const seatMaps = await getDuffelSeatMaps(parsed.data.offerId);
    return NextResponse.json({ seatMaps, unavailable: seatMaps.length === 0 });
  } catch (error) {
    const optionalUnavailable =
      error instanceof DuffelApiError &&
      (error.status === 422 || error.status === 502 || error.code === "seat_map_unavailable" || error.code === "airline_internal");
    if (optionalUnavailable) {
      return NextResponse.json({ seatMaps: [], unavailable: true, message: "Seat selection is unavailable for this itinerary." });
    }
    console.error("Duffel seat-map request failed", { message: error instanceof Error ? error.message : "Unknown error" });
    return NextResponse.json(
      { message: "Seat selection is unavailable for this itinerary.", seatMaps: [], unavailable: true },
      { status: 200 },
    );
  }
}
