import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { auditLog } from "@/lib/logging";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";

type Params = { params: Promise<{ id: string }> };
const schema = z.object({ requestType: z.enum(["cancellation", "refund"]), reason: z.string().trim().min(10).max(2000) });

export async function GET(_: NextRequest, { params }: Params) {
  try {
    const user = await requireActiveUser(); const { id } = await params;
    const { data, error } = await createSupabaseAdminClient().from("booking_change_requests")
      .select("id, request_type, reason, status, provider_reference, requested_amount, approved_amount, currency, created_at, updated_at")
      .eq("flight_booking_id", id).eq("user_id", user.id).order("created_at", { ascending: false });
    if (error) throw error;
    return NextResponse.json({ data });
  } catch { return NextResponse.json({ message: "Unable to load booking requests." }, { status: 401 }); }
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
    const user = await requireActiveUser(); const { id } = await params;
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ message: "Provide a valid request type and reason." }, { status: 400 });
    const supabase = createSupabaseAdminClient();
    const { data: booking } = await supabase.from("flight_bookings").select("id, status, currency, raw_offer, fare_conditions, cancellation_status, refund_status").eq("id", id).eq("user_id", user.id).maybeSingle();
    if (!booking) return NextResponse.json({ message: "Booking not found." }, { status: 404 });
    if (!["paid", "payment_received_booking_pending", "booking_processing", "booked", "ticketed"].includes(booking.status)) {
      return NextResponse.json({ message: "This booking state is not eligible for a cancellation or refund request." }, { status: 409 });
    }
    const { data, error } = await supabase.from("booking_change_requests").insert({
      flight_booking_id: id, user_id: user.id, request_type: parsed.data.requestType, reason: parsed.data.reason,
      currency: booking.currency, provider_policy_snapshot: booking.fare_conditions || { conditions: booking.raw_offer?.conditions || null },
    }).select("id, status").single();
    if (error?.code === "23505") return NextResponse.json({ message: `An open ${parsed.data.requestType} request already exists.` }, { status: 409 });
    if (error || !data) throw error || new Error("Unable to save request.");
    await supabase.from("flight_bookings").update({
      cancellation_status: parsed.data.requestType === "cancellation" ? "requested" : booking.cancellation_status,
      refund_status: parsed.data.requestType === "refund" ? "requested" : booking.refund_status,
    }).eq("id", id).eq("user_id", user.id);
    await auditLog({ actorId: user.id, action: `${parsed.data.requestType}_requested`, entityTable: "flight_bookings", entityId: id, metadata: { changeRequestId: data.id } });
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to submit request.";
    return NextResponse.json({ message: message === "Unauthorized" ? "Authentication required." : "Unable to submit the booking request." }, { status: message === "Unauthorized" ? 401 : 500 });
  }
}
