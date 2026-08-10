import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import {
  fulfillFlightBooking,
  publicBooking,
  type FlightBookingRecord,
} from "@/lib/flight-bookings";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const retrySchema = z.object({ bookingId: z.string().uuid() });

export async function POST(request: NextRequest) {
  try {
    if (!hasValidOrigin(request)) {
      return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
    }

    const admin = await requireAdmin();
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!rateLimit(`duffel-order-retry:${ip}:${admin.id}`).ok) {
      return NextResponse.json({ message: "Too many requests." }, { status: 429 });
    }

    const parsed = retrySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ message: "A valid booking ID is required." }, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("flight_bookings")
      .select("*")
      .eq("id", parsed.data.bookingId)
      .maybeSingle();
    if (error || !data) {
      return NextResponse.json({ message: "Booking not found." }, { status: 404 });
    }
    const booking = data as FlightBookingRecord;
    if (booking.booking_error?.outcome_may_be_ambiguous) {
      return NextResponse.json(
        { message: "Check Duffel for an existing order before retrying this ambiguous failure." },
        { status: 409 },
      );
    }

    const result = await fulfillFlightBooking(parsed.data.bookingId);
    return NextResponse.json(
      { state: result.state, booking: publicBooking(result.booking) },
      { status: result.state === "not_claimed" ? 202 : 200 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Airline booking failed.";
    console.error("Admin Duffel order retry failed", { message });
    const status = message === "Unauthorized" ? 401 : message === "Forbidden" ? 403 : 409;
    return NextResponse.json(
      {
        message:
          status === 401
            ? "Authentication required."
            : status === 403
              ? "Administrator access required."
              : "The booking remains pending and requires reconciliation.",
      },
      { status },
    );
  }
}
