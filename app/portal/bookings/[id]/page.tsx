import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Download } from "lucide-react";
import { PrintItineraryButton } from "@/components/booking/PrintItineraryButton";
import { BookingChangeRequestForm } from "@/components/booking/BookingChangeRequestForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { publicBooking, type FlightBookingRecord } from "@/lib/flight-bookings";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

function displayDate(value?: string | null) {
  return value
    ? new Intl.DateTimeFormat("en", { dateStyle: "full", timeStyle: "short" }).format(new Date(value))
    : "Pending";
}

export default async function PortalBookingDetailPage({ params }: Props) {
  const user = await getCurrentUser();
  if (!user) redirect("/portal/login");
  const { id } = await params;
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("flight_bookings")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error || !data) notFound();
  const booking = publicBooking(data as FlightBookingRecord);

  return (
    <main className="mx-auto max-w-5xl px-5 py-12 print:py-4">
      <section className="rounded-3xl border bg-white p-6 shadow-xl sm:p-10 print:border-0 print:shadow-none">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Badge>Flight booking</Badge>
            <h1 className="mt-4 text-3xl font-bold">{booking.airline || "Airline booking"}</h1>
            <p className="mt-2 text-lg text-slate-600">{[booking.origin, booking.destination].filter(Boolean).join(" → ") || "Itinerary pending"}</p>
          </div>
          <Badge variant="outline">{booking.status.replaceAll("_", " ")}</Badge>
        </div>

        <div className="mt-8 grid gap-5 rounded-2xl bg-slate-50 p-6 sm:grid-cols-2 lg:grid-cols-3">
          <div><p className="text-sm text-slate-500">Departure</p><p className="font-semibold">{displayDate(booking.departure)}</p></div>
          <div><p className="text-sm text-slate-500">Arrival</p><p className="font-semibold">{displayDate(booking.arrival)}</p></div>
          <div><p className="text-sm text-slate-500">Flight numbers</p><p className="font-semibold">{booking.flightNumbers.join(", ") || "Pending"}</p></div>
          <div><p className="text-sm text-slate-500">Booking reference / PNR</p><p className="font-semibold">{booking.bookingReference || "Pending"}</p></div>
          <div><p className="text-sm text-slate-500">Ticket numbers</p><p className="font-semibold">{booking.ticketNumbers.join(", ") || "Not issued yet"}</p></div>
          <div><p className="text-sm text-slate-500">Amount paid</p><p className="font-semibold">{booking.currency} {booking.amountPaid.toFixed(2)}</p></div>
          {booking.cancellationStatus ? <div><p className="text-sm text-slate-500">Cancellation</p><p className="font-semibold">{booking.cancellationStatus}</p></div> : null}
          {booking.refundStatus ? <div><p className="text-sm text-slate-500">Refund</p><p className="font-semibold">{booking.refundStatus}</p></div> : null}
        </div>

        <div className="mt-8">
          <h2 className="text-xl font-bold">Passengers</h2>
          <div className="mt-3 divide-y rounded-xl border">
            {booking.passengers.map((passenger, index) => (
              <div key={`${passenger.firstName}-${passenger.lastName}-${index}`} className="flex justify-between p-4">
                <span className="font-medium">{passenger.firstName} {passenger.lastName}</span>
                <span className="text-sm text-slate-500">{passenger.passengerType}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3 print:hidden">
          <PrintItineraryButton />
          <Button asChild variant="outline"><a href={`/api/bookings/${booking.id}/itinerary`}><Download className="mr-2 h-4 w-4" />Download itinerary</a></Button>
          <Button asChild><Link href="/portal/bookings">All bookings</Link></Button>
        </div>
        {!["cancelled", "refunded", "failed"].includes(booking.status) ? (
          <div className="mt-8 border-t pt-8 print:hidden">
            <h2 className="text-xl font-bold">Cancellation or refund review</h2>
            <p className="mt-2 text-sm text-slate-600">Airline fare rules, used segments, supplier fees and Jay service fees may affect eligibility and amount. A request is not confirmed until reviewed and recorded.</p>
            <div className="mt-5 max-w-xl"><BookingChangeRequestForm bookingId={booking.id} /></div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
