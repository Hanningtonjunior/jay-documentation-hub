import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { hasValidOrigin } from "@/lib/security";
import { auditLog } from "@/lib/logging";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { insuranceRequestSchema } from "@/lib/trip-validations";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const user = await requireUser();
  const parsed = insuranceRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Invalid insurance request details.", errors: parsed.error.flatten() }, { status: 400 });
  const body = parsed.data;
  const supabase = createSupabaseAdminClient();

  for (const [table, id] of [["trips", body.tripId], ["travellers", body.travellerId]] as const) {
    if (!id) continue;
    const { data: owned } = await supabase.from(table).select("id").eq("id", id).eq("user_id", user.id).maybeSingle();
    if (!owned) return NextResponse.json({ message: `${table === "trips" ? "Trip" : "Traveller"} not found.` }, { status: 404 });
  }

  let existingQuery = supabase.from("insurance_requests").select("*")
    .eq("user_id", user.id)
    .eq("destination_country", body.destinationCountry)
    .in("status", ["DRAFT", "QUOTE_REQUESTED"]);
  existingQuery = body.tripId ? existingQuery.eq("trip_id", body.tripId) : existingQuery.is("trip_id", null);
  existingQuery = body.travellerId ? existingQuery.eq("traveller_id", body.travellerId) : existingQuery.is("traveller_id", null);
  const { data: existing } = await existingQuery.order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (existing) return NextResponse.json({ data: existing, duplicate: true });

  const { data, error } = await supabase.from("insurance_requests").insert({
    user_id: user.id,
    trip_id: body.tripId || null,
    traveller_id: body.travellerId || null,
    destination_country: body.destinationCountry,
    residence_country: body.residenceCountry || null,
    departure_date: body.departureDate || null,
    return_date: body.returnDate || null,
    requested_coverage: body.requestedCoverage || null,
    status: "QUOTE_REQUESTED",
  }).select("*").single();
  if (error) return NextResponse.json({ message: "Insurance request could not be saved." }, { status: 500 });
  await auditLog({ actorId: user.id, action: "insurance_quote_requested", entityTable: "insurance_requests", entityId: data.id });
  return NextResponse.json({ data });
}
