import { NextRequest, NextResponse } from "next/server";
import { requireActiveUser } from "@/lib/auth";
import { enforceTravellerLimit, EntitlementError } from "@/lib/entitlements";
import { hasValidOrigin } from "@/lib/security";
import { auditLog } from "@/lib/logging";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { travellerInputSchema } from "@/lib/trip-validations";

export async function GET() {
  const user = await requireActiveUser();
  const { data, error } = await createSupabaseAdminClient().from("travellers").select("*").eq("user_id", user.id).order("created_at");
  if (error) return NextResponse.json({ message: "Unable to load travellers." }, { status: 500 });
  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const user = await requireActiveUser();
  const parsed = travellerInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Invalid traveller details.", errors: parsed.error.flatten() }, { status: 400 });
  const body = parsed.data;
  try {
    await enforceTravellerLimit(user.id, !body.id);
  } catch (error) {
    if (error instanceof EntitlementError) {
      return NextResponse.json({ message: error.message, code: error.code }, { status: error.status });
    }
    throw error;
  }
  const payload = { user_id: user.id, relationship: body.relationship || "PRIMARY", legal_first_name: body.legalFirstName, middle_name: body.middleName || null, last_name: body.lastName, date_of_birth: body.dateOfBirth || null, nationality: body.nationality || null, passport_number: body.passportNumber || null, passport_issuing_country: body.passportIssuingCountry || null, passport_expiry_date: body.passportExpiryDate || null, residence_country: body.residenceCountry || null, phone: body.phone || null, address: body.address || null, employment_status: body.employmentStatus || null, employer: body.employer || null, occupation: body.occupation || null };
  const supabase = createSupabaseAdminClient();
  const query = body.id ? supabase.from("travellers").update(payload).eq("id", body.id).eq("user_id", user.id) : supabase.from("travellers").insert(payload);
  const { data, error } = await query.select("*").maybeSingle();
  if (error) return NextResponse.json({ message: "Traveller could not be saved." }, { status: 500 });
  if (!data) return NextResponse.json({ message: "Traveller not found." }, { status: 404 });
  await auditLog({ actorId: user.id, action: body.id ? "traveller_updated" : "traveller_created", entityTable: "travellers", entityId: data.id });
  return NextResponse.json({ data });
}
