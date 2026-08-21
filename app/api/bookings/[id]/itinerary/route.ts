import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { publicBooking, type FlightBookingRecord } from "@/lib/flight-bookings";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("flight_bookings")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (error || !data) return NextResponse.json({ message: "Booking not found." }, { status: 404 });

    const booking = publicBooking(data as FlightBookingRecord);
    const itinerary = [
      "JAY Documentation Hub — Flight Itinerary",
      `Booking status: ${booking.bookingStatus}`,
      `Ticket status: ${booking.ticketStatus}`,
      `Airline: ${booking.airline || "Pending"}`,
      `Route: ${[booking.origin, booking.destination].filter(Boolean).join(" to ") || "Pending"}`,
      `Departure: ${booking.departure || "Pending"}`,
      `Arrival: ${booking.arrival || "Pending"}`,
      `Flight numbers: ${booking.flightNumbers.join(", ") || "Pending"}`,
      `Booking reference / PNR: ${booking.bookingReference || "Pending"}`,
      `Ticket numbers: ${booking.ticketNumbers.join(", ") || "Not issued yet"}`,
      "",
      "Passengers:",
      ...booking.passengers.map((passenger) => `- ${passenger.firstName} ${passenger.lastName} (${passenger.passengerType})`),
      "",
      "Passenger requests:",
      ...booking.passengers.flatMap((passenger) => [
        passenger.mealPreference ? `- ${passenger.firstName}: meal preference — ${passenger.mealPreference} (requested, not guaranteed)` : "",
        passenger.specialAssistance ? `- ${passenger.firstName}: special assistance — ${passenger.specialAssistance} (requested, not guaranteed)` : "",
      ]).filter(Boolean),
    ].join("\r\n");
    const filename = `jay-itinerary-${booking.bookingReference || booking.id}.txt`.replace(/[^A-Za-z0-9._-]/g, "-");

    return new NextResponse(itinerary, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store, max-age=0",
      },
    });
  } catch (error) {
    const unauthorized = error instanceof Error && error.message === "Unauthorized";
    return NextResponse.json(
      { message: unauthorized ? "Authentication required." : "Unable to download itinerary." },
      { status: unauthorized ? 401 : 500 },
    );
  }
}
