import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { unknownVisaResult } from "@/lib/trip-assistance";

export async function POST(request: NextRequest) {
  await requireUser();
  const { passportCountry, residenceCountry, destinationCountry, travelPurpose = "TOURISM" } = await request.json();
  if (!passportCountry || !destinationCountry) return NextResponse.json({ message: "Nationality and destination are required." }, { status: 400 });
  const supabase = createSupabaseAdminClient();
  let query = supabase.from("visa_rules").select("*").eq("passport_country", passportCountry).eq("destination_country", destinationCountry).eq("travel_purpose", travelPurpose).eq("is_active", true).not("verified_at", "is", null);
  if (residenceCountry) query = query.or(`residence_country.is.null,residence_country.eq.${residenceCountry}`);
  const { data: rule } = await query.order("residence_country", { ascending: false }).limit(1).maybeSingle();
  if (!rule) return NextResponse.json(unknownVisaResult());
  const { data: documents } = await supabase.from("visa_rule_documents").select("*").eq("visa_rule_id", rule.id).order("sort_order");
  return NextResponse.json({ status: rule.visa_status, rule, documents: documents || [], verified: true, message: "Requirements are based on Jay's verified rule and should be reviewed before submission." });
}
