import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { unknownVisaResult } from "@/lib/trip-assistance";
import { visaCheckSchema } from "@/lib/trip-validations";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  await requireUser();
  const parsed = visaCheckSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Invalid visa check details." }, { status: 400 });
  const { passportCountry, residenceCountry, destinationCountry, travelPurpose } = parsed.data;
  const supabase = createSupabaseAdminClient();
  const { data: candidates, error } = await supabase.from("visa_rules").select("*").eq("passport_country", passportCountry).eq("destination_country", destinationCountry).eq("travel_purpose", travelPurpose).eq("is_active", true).not("verified_at", "is", null).limit(20);
  if (error) return NextResponse.json({ message: "Unable to check visa requirements." }, { status: 503 });
  const rule = candidates?.find((candidate) => candidate.residence_country === residenceCountry) || candidates?.find((candidate) => candidate.residence_country === null);
  if (!rule) return NextResponse.json(unknownVisaResult());
  const { data: documents } = await supabase.from("visa_rule_documents").select("*").eq("visa_rule_id", rule.id).order("sort_order");
  return NextResponse.json({ status: rule.visa_status, rule, documents: documents || [], verified: true, message: "Requirements are based on Jay's verified rule and should be reviewed before submission." });
}
