import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { advisorLeadSchema } from "@/lib/validations";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const ip = (await headers()).get("x-forwarded-for") || "local";
  if (!rateLimit(`advisor:${ip}`).ok) return NextResponse.json({ message: "Too many requests." }, { status: 429 });

  const parsed = advisorLeadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Invalid form submission.", errors: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data;
  const user = await getCurrentUser();

  const supabase = createSupabaseAdminClient();
  const { data: created, error } = await supabase
    .from("advisor_leads")
    .insert({
        user_id: user?.id || null,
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
  if (error) return NextResponse.json({ message: "Advisor inquiry could not be saved. Please try again." }, { status: 503 });

  await sendJayMailEvent({
      event: "travel_advisor.requested",
      to: data.email,
      variables: {
        customerName: data.name,
        requestId: created.id,
        tripType: data.tripType,
        destination: data.destination || undefined,
        travelDates: data.travelDates || undefined,
      },
      idempotencyKey: jayMailIdempotency.travelAdvisorRequested(created.id),
    });
  return NextResponse.json({ message: "Advisor inquiry received." });
}
