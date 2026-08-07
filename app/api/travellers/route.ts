import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { hasValidOrigin } from "@/lib/security";
import { auditLog } from "@/lib/logging";
import { createSupabaseAdminClient } from "@/lib/supabase";

export async function GET() {
  const user = await requireUser();
  const { data, error } = await createSupabaseAdminClient().from("travellers").select("*").eq("user_id", user.id).order("created_at");
  if (error) return NextResponse.json({ message: error.message }, { status: 500 });
  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const user = await requireUser();
  const body = await request.json();
  if (!body.legalFirstName || !body.lastName) return NextResponse.json({ message: "Legal first and last name are required." }, { status: 400 });
  const payload = { user_id: user.id, relationship: body.relationship || "PRIMARY", legal_first_name: body.legalFirstName, middle_name: body.middleName || null, last_name: body.lastName, date_of_birth: body.dateOfBirth || null, nationality: body.nationality || null, passport_number: body.passportNumber || null, passport_issuing_country: body.passportIssuingCountry || null, passport_expiry_date: body.passportExpiryDate || null, residence_country: body.residenceCountry || null, phone: body.phone || null, address: body.address || null, employment_status: body.employmentStatus || null, employer: body.employer || null, occupation: body.occupation || null };
  const supabase = createSupabaseAdminClient();
  const query = body.id ? supabase.from("travellers").update(payload).eq("id", body.id).eq("user_id", user.id) : supabase.from("travellers").insert(payload);
  const { data, error } = await query.select("*").single();
  if (error) return NextResponse.json({ message: error.message }, { status: 500 });
  await auditLog({ actorId: user.id, action: body.id ? "traveller_updated" : "traveller_created", entityTable: "travellers", entityId: data.id });
  return NextResponse.json({ data });
}
