import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { visaRequestSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const ip = (await headers()).get("x-forwarded-for") || "local";
  if (!rateLimit(`visa:${ip}`).ok) {
    return NextResponse.json({ message: "Too many requests. Please try again shortly." }, { status: 429 });
  }

  const parsed = visaRequestSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid form submission.", errors: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  const payload = {
    nationality: data.nationality,
    destination_country: data.destinationCountry,
    purpose_of_travel: data.purposeOfTravel,
    travel_date: data.travelDate,
    email: data.email,
    phone: data.phone,
    notes: data.notes || null,
    status: "New"
  };

  let visaRequestId: string | null = null;

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const supabase = createSupabaseAdminClient();
    const { data: created, error } = await supabase
      .from("visa_requests")
      .insert(payload)
      .select("id")
      .single();
    if (error) return NextResponse.json({ message: error.message }, { status: 500 });
    visaRequestId = created.id;
  }

  if (visaRequestId) {
    await sendJayMailEvent({
      event: "visa.requested",
      to: data.email,
      variables: {
        requestId: visaRequestId,
        nationality: data.nationality,
        destinationCountry: data.destinationCountry,
        purposeOfTravel: data.purposeOfTravel,
        travelDate: data.travelDate,
      },
      idempotencyKey: jayMailIdempotency.visaRequested(visaRequestId),
    });
  }
  return NextResponse.json({ message: "Visa request received." });
}
