import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { hasValidOrigin } from "@/lib/security";
import { auditLog } from "@/lib/logging";
import { createSupabaseAdminClient } from "@/lib/supabase";

export async function GET() {
  const user = await requireUser();
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from("trips").select("*, travellers(*)").eq("user_id", user.id).order("updated_at", { ascending: false });
  if (error) return NextResponse.json({ message: error.message }, { status: 500 });
  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const user = await requireUser();
  const body = await request.json();
  const supabase = createSupabaseAdminClient();
  const payload = { user_id: user.id, primary_traveller_id: body.primaryTravellerId || null, origin_country: body.originCountry || null, destination_country: body.destinationCountry || null, departure_date: body.departureDate || null, return_date: body.returnDate || null, purpose: body.purpose || "TOURISM", status: body.status || "DRAFT" };
  const query = body.id ? supabase.from("trips").update(payload).eq("id", body.id).eq("user_id", user.id) : supabase.from("trips").insert(payload);
  const { data, error } = await query.select("*").single();
  if (error) return NextResponse.json({ message: error.message }, { status: 500 });
  await auditLog({ actorId: user.id, action: body.id ? "trip_updated" : "trip_created", entityTable: "trips", entityId: data.id });
  return NextResponse.json({ data });
}
