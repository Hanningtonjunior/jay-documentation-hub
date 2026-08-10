import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import {
  fulfillFlightBooking,
  resendFlightBookingConfirmation,
  type FlightBookingRecord,
} from "@/lib/flight-bookings";
import { auditLog } from "@/lib/logging";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const actionSchema = z.object({
  action: z.enum(["retry_order", "resend_confirmation"]),
  actionId: z.string().uuid(),
});

export async function POST(request: NextRequest, { params }: Params) {
  try {
    if (!hasValidOrigin(request)) {
      return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
    }
    const admin = await requireAdmin();
    const { id } = await params;
    const parsed = actionSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ message: "Invalid booking action." }, { status: 400 });
    if (!rateLimit(`admin-booking-action:${admin.id}:${id}`).ok) {
      return NextResponse.json({ message: "Too many requests." }, { status: 429 });
    }

    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase.from("flight_bookings").select("*").eq("id", id).maybeSingle();
    if (error || !data) return NextResponse.json({ message: "Booking not found." }, { status: 404 });
    const booking = data as FlightBookingRecord;

    if (parsed.data.action === "retry_order") {
      if (booking.duffel_order_id) {
        return NextResponse.json({ message: "This booking already has a Duffel order." }, { status: 409 });
      }
      if (booking.booking_error?.outcome_may_be_ambiguous) {
        return NextResponse.json(
          { message: "Check Duffel for an existing order before retrying this ambiguous failure." },
          { status: 409 },
        );
      }
      await fulfillFlightBooking(id);
      await auditLog({ actorId: admin.id, action: "admin_retry_duffel_order", entityTable: "flight_bookings", entityId: id, metadata: { actionId: parsed.data.actionId } });
      return NextResponse.json({ message: "Booking fulfillment completed." });
    }

    const result = await resendFlightBookingConfirmation(booking, parsed.data.actionId);
    if (!result.accepted) {
      return NextResponse.json({ message: "The confirmation email was not accepted for delivery." }, { status: 502 });
    }
    await auditLog({ actorId: admin.id, action: "admin_resend_booking_confirmation", entityTable: "flight_bookings", entityId: id, metadata: { actionId: parsed.data.actionId } });
    return NextResponse.json({ message: "Confirmation email accepted for delivery." });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Booking action failed.";
    console.error("Admin booking action failed", { message });
    const status = message === "Unauthorized" ? 401 : message === "Forbidden" ? 403 : 409;
    return NextResponse.json(
      { message: status === 409 ? "Booking action failed; review the failure state before retrying." : message },
      { status },
    );
  }
}
