import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { visaRequestSchema } from "@/lib/validations";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const ip = (await headers()).get("x-forwarded-for") || "local";
  if (!rateLimit(`visa:${ip}`).ok) {
    return NextResponse.json({ message: "Too many requests. Please try again shortly." }, { status: 429 });
  }

  const parsed = visaRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid form submission.", errors: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  const user = await getCurrentUser();
  const payload = {
    user_id: user?.id || null,
    nationality: data.nationality,
    destination_country: data.destinationCountry,
    purpose_of_travel: data.purposeOfTravel,
    travel_date: data.travelDate,
    email: data.email,
    phone: data.phone,
    notes: data.notes || null,
    status: "New"
  };

  const supabase = createSupabaseAdminClient();
  const { data: created, error } = await supabase
    .from("visa_requests")
    .insert(payload)
    .select("id")
    .single();
  if (error) return NextResponse.json({ message: "Visa request could not be saved. Please try again." }, { status: 503 });

  await sendJayMailEvent({
      event: "visa.requested",
      to: data.email,
      variables: {
        requestId: created.id,
        nationality: data.nationality,
        destinationCountry: data.destinationCountry,
        purposeOfTravel: data.purposeOfTravel,
        travelDate: data.travelDate,
      },
      idempotencyKey: jayMailIdempotency.visaRequested(created.id),
    });
  return NextResponse.json({ message: "Visa request received." });
}
