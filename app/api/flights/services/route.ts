import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDuffelOffer } from "@/lib/duffel";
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
    if (!rateLimit(`duffel-services:${ip}`).ok) return NextResponse.json({ message: "Too many requests." }, { status: 429 });

    const supabase = createSupabaseAdminClient();
    const { data: stored } = await supabase
      .from("duffel_offers")
      .select("id")
      .eq("duffel_offer_id", parsed.data.offerId)
      .maybeSingle();
    if (!stored) return NextResponse.json({ message: "Offer not found." }, { status: 404 });

    const offer = await getDuffelOffer(parsed.data.offerId, true);
    const services = Array.isArray(offer.available_services) ? offer.available_services : [];
    return NextResponse.json({ services });
  } catch (error) {
    console.error("Duffel services request failed", { message: error instanceof Error ? error.message : "Unknown error" });
    return NextResponse.json(
      { message: "Airline services are currently unavailable.", services: [] },
      { status: 200 },
    );
  }
}
