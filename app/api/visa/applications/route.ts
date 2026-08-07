import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { hasValidOrigin } from "@/lib/security";
import { auditLog } from "@/lib/logging";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { createSupabaseAdminClient } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const user = await requireUser(); const body = await request.json();
  if (!body.destinationCountry || !body.travellerId) return NextResponse.json({ message: "Traveller and destination are required." }, { status: 400 });
  const supabase = createSupabaseAdminClient();
  const { data: application, error } = await supabase.from("visa_applications").insert({ user_id: user.id, traveller_id: body.travellerId, trip_id: body.tripId || null, visa_rule_id: body.ruleId || null, destination_country: body.destinationCountry, visa_type: body.visaType || null, travel_purpose: body.purpose || "TOURISM", departure_date: body.departureDate || null, return_date: body.returnDate || null, status: body.ruleId ? "AWAITING_DOCUMENTS" : "DRAFT" }).select("*").single();
  if (error) return NextResponse.json({ message: error.message }, { status: 500 });
  if (Array.isArray(body.documents) && body.documents.length) await supabase.from("visa_application_documents").insert(body.documents.map((d: { document_type: string; required?: boolean; instructions?: string }) => ({ visa_application_id: application.id, document_type: d.document_type, required: d.required !== false, instructions: d.instructions || null })));
  await supabase.from("case_events").insert({ visa_application_id: application.id, actor_id: user.id, event_type: "APPLICATION_CREATED", customer_visible: true, message: "Your visa assistance application was created." });
  await auditLog({ actorId: user.id, action: "application_created", entityTable: "visa_applications", entityId: application.id });
  if (user.email) {
    await sendJayMailEvent({
      event: "visa.application_created",
      to: user.email,
      variables: {
        applicationId: application.id,
        reference: application.reference,
        destinationCountry: application.destination_country,
        status: application.status,
      },
      idempotencyKey: jayMailIdempotency.visaApplicationCreated(application.id),
    });
  }
  return NextResponse.json({ data: application });
}
