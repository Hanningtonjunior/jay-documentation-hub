import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { hasValidOrigin } from "@/lib/security";
import { auditLog } from "@/lib/logging";
import { createSupabaseAdminClient } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const user = await requireUser(); const body = await request.json();
  if (!body.destinationCountry) return NextResponse.json({ message: "Destination is required." }, { status: 400 });
  const { data, error } = await createSupabaseAdminClient().from("insurance_requests").insert({ user_id: user.id, trip_id: body.tripId || null, traveller_id: body.travellerId || null, destination_country: body.destinationCountry, residence_country: body.residenceCountry || null, departure_date: body.departureDate || null, return_date: body.returnDate || null, requested_coverage: body.requestedCoverage || null, status: "QUOTE_REQUESTED" }).select("*").single();
  if (error) return NextResponse.json({ message: error.message }, { status: 500 });
  await auditLog({ actorId: user.id, action: "insurance_quote_requested", entityTable: "insurance_requests", entityId: data.id });
  return NextResponse.json({ data });
}
