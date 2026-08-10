import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { hasValidOrigin } from "@/lib/security";
import { auditLog } from "@/lib/logging";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { visaApplicationSchema } from "@/lib/trip-validations";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const user = await requireUser();
  const parsed = visaApplicationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Invalid visa application details.", errors: parsed.error.flatten() }, { status: 400 });
  const body = parsed.data;
  const supabase = createSupabaseAdminClient();

  const { data: traveller } = await supabase.from("travellers").select("id").eq("id", body.travellerId).eq("user_id", user.id).maybeSingle();
  if (!traveller) return NextResponse.json({ message: "Traveller not found." }, { status: 404 });
  if (body.tripId) {
    const { data: trip } = await supabase.from("trips").select("id").eq("id", body.tripId).eq("user_id", user.id).maybeSingle();
    if (!trip) return NextResponse.json({ message: "Trip not found." }, { status: 404 });
  }
  if (body.ruleId) {
    const { data: rule } = await supabase.from("visa_rules").select("id, destination_country, is_active, verified_at").eq("id", body.ruleId).maybeSingle();
    if (!rule || !rule.is_active || !rule.verified_at || rule.destination_country !== body.destinationCountry) {
      return NextResponse.json({ message: "Verified visa rule not found." }, { status: 404 });
    }
  }

  let existingQuery = supabase.from("visa_applications").select("*")
    .eq("user_id", user.id)
    .eq("traveller_id", body.travellerId)
    .eq("destination_country", body.destinationCountry)
    .eq("travel_purpose", body.purpose)
    .in("status", ["DRAFT", "AWAITING_DOCUMENTS"]);
  existingQuery = body.tripId ? existingQuery.eq("trip_id", body.tripId) : existingQuery.is("trip_id", null);
  const { data: existing } = await existingQuery.order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (existing) return NextResponse.json({ data: existing, duplicate: true });

  const { data: application, error } = await supabase.from("visa_applications").insert({
    user_id: user.id,
    traveller_id: body.travellerId,
    trip_id: body.tripId || null,
    visa_rule_id: body.ruleId || null,
    destination_country: body.destinationCountry,
    visa_type: body.visaType || null,
    travel_purpose: body.purpose,
    departure_date: body.departureDate || null,
    return_date: body.returnDate || null,
    status: body.ruleId ? "AWAITING_DOCUMENTS" : "DRAFT",
  }).select("*").single();
  if (error) return NextResponse.json({ message: "Visa application could not be created." }, { status: 500 });

  if (body.documents.length) {
    const { error: documentsError } = await supabase.from("visa_application_documents").insert(body.documents.map((document) => ({
      visa_application_id: application.id,
      document_type: document.document_type,
      required: document.required !== false,
      instructions: document.instructions || null,
    })));
    if (documentsError) {
      await supabase.from("visa_applications").delete().eq("id", application.id).eq("user_id", user.id);
      return NextResponse.json({ message: "Visa checklist could not be saved." }, { status: 500 });
    }
  }

  await supabase.from("case_events").insert({ visa_application_id: application.id, actor_id: user.id, event_type: "APPLICATION_CREATED", customer_visible: true, message: "Your visa assistance application was created." });
  await auditLog({ actorId: user.id, action: "application_created", entityTable: "visa_applications", entityId: application.id });
  if (user.email) {
    await sendJayMailEvent({
      event: "visa.application_created",
      to: user.email,
      variables: { applicationId: application.id, reference: application.reference, destinationCountry: application.destination_country, status: application.status },
      idempotencyKey: jayMailIdempotency.visaApplicationCreated(application.id),
    });
  }
  return NextResponse.json({ data: application });
}
