import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { advisorLeadSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const ip = (await headers()).get("x-forwarded-for") || "local";
  if (!rateLimit(`advisor:${ip}`).ok) return NextResponse.json({ message: "Too many requests." }, { status: 429 });

  const parsed = advisorLeadSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Invalid form submission.", errors: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data;

  let advisorRequestId: string | null = null;

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const supabase = createSupabaseAdminClient();
    const { data: created, error } = await supabase
      .from("advisor_leads")
      .insert({
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        trip_type: data.tripType,
        destination: data.destination || null,
        travel_dates: data.travelDates || null,
        budget: data.budget || null,
        notes: data.notes || null,
        status: "New"
      })
      .select("id")
      .single();
    if (error) return NextResponse.json({ message: error.message }, { status: 500 });
    advisorRequestId = created.id;
  }

  if (advisorRequestId) {
    await sendJayMailEvent({
      event: "travel_advisor.requested",
      to: data.email,
      variables: {
        customerName: data.name,
        requestId: advisorRequestId,
        tripType: data.tripType,
        destination: data.destination || undefined,
        travelDates: data.travelDates || undefined,
      },
      idempotencyKey: jayMailIdempotency.travelAdvisorRequested(advisorRequestId),
    });
  }
  return NextResponse.json({ message: "Advisor inquiry received." });
}
