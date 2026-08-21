import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase.from("flight_bookings")
      .select("booking_reference, ticket_status, ticket_numbers, airline, origin, destination, departure, arrival, flight_numbers, passenger_payload")
      .eq("id", id).eq("user_id", user.id).maybeSingle();
    if (error || !data) return NextResponse.json({ message: "Booking not found." }, { status: 404 });
    if (data.ticket_status !== "ticketed" || !data.ticket_numbers?.length) {
      return NextResponse.json({ message: "The e-ticket has not been issued yet." }, { status: 409 });
    }
    const passengers = Array.isArray(data.passenger_payload) ? data.passenger_payload as Array<{ firstName?: string; lastName?: string }> : [];
    const lines = [
      "JAY Documentation Hub — E-ticket",
      `Booking reference / PNR: ${data.booking_reference || "Pending"}`,
      `Ticket number(s): ${data.ticket_numbers.join(", ")}`,
      `Airline: ${data.airline || "Airline"}`,
      `Route: ${[data.origin, data.destination].filter(Boolean).join(" to ")}`,
      `Departure: ${data.departure || "Pending"}`,
      `Arrival: ${data.arrival || "Pending"}`,
      `Flight numbers: ${data.flight_numbers?.join(", ") || "Pending"}`,
      "",
      "Passengers:",
      ...passengers.map((passenger) => `- ${passenger.firstName || ""} ${passenger.lastName || ""}`.trim()),
    ].join("\r\n");
    const filename = `jay-e-ticket-${data.booking_reference || "booking"}.txt`.replace(/[^A-Za-z0-9._-]/g, "-");
    return new NextResponse(lines, { headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store, max-age=0",
    } });
  } catch (error) {
    const unauthorized = error instanceof Error && error.message === "Unauthorized";
    return NextResponse.json({ message: unauthorized ? "Authentication required." : "Unable to download e-ticket." }, { status: unauthorized ? 401 : 500 });
  }
}
