import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { publicBooking, type FlightBookingRecord } from "@/lib/flight-bookings";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { stripe } from "@/lib/stripe";

export const dynamic = "force-dynamic";

const sessionIdSchema = z.string().regex(/^cs_(test_|live_)[A-Za-z0-9]+$/);

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    if (!stripe) {
      return NextResponse.json({ message: "Stripe is not configured." }, { status: 503 });
    }

    const parsed = sessionIdSchema.safeParse(request.nextUrl.searchParams.get("session_id"));
    if (!parsed.success) {
      return NextResponse.json({ message: "Invalid session ID." }, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();
    const { data: booking, error } = await supabase
      .from("flight_bookings")
      .select("*")
      .eq("stripe_session_id", parsed.data)
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!booking) return NextResponse.json({ message: "Booking not found." }, { status: 404 });

    const session = await stripe.checkout.sessions.retrieve(parsed.data);
    if (session.metadata?.bookingId !== booking.id || session.metadata?.userId !== user.id) {
      return NextResponse.json({ message: "Payment session does not match this booking." }, { status: 403 });
    }

    return NextResponse.json({
      paymentStatus: session.payment_status,
      booking: publicBooking(booking as FlightBookingRecord),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load booking.";
    console.error("Payment session read failed", { message });
    return NextResponse.json(
      { message: message === "Unauthorized" ? "Authentication required." : "Unable to load booking." },
      { status: message === "Unauthorized" ? 401 : 500 },
    );
  }
}
