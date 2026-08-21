import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

function displayDate(value: unknown) {
  if (typeof value !== "string" || !value) return "Pending";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default async function PortalBookingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/portal/login");

  const supabase = createSupabaseAdminClient();
  const { data: bookings, error } = await supabase
    .from("flight_bookings")
    .select("id, airline, origin, destination, departure, booking_reference, ticket_numbers, customer_amount, currency, status, payment_status, booking_status, ticket_status, cancellation_status, refund_status, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <section className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <Badge>Client Portal</Badge>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-accent">My flight bookings</h1>
            <p className="mt-2 text-slate-600">Confirmed, pending, cancelled, and refunded bookings.</p>
          </div>
          <Button asChild variant="outline"><Link href="/portal">Back to dashboard</Link></Button>
        </div>

        {error ? (
          <Card className="mt-8"><CardContent className="p-6 text-rose-700">Bookings are temporarily unavailable.</CardContent></Card>
        ) : bookings?.length ? (
          <div className="mt-8 grid gap-5">
            {bookings.map((booking) => (
              <Card key={booking.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <CardTitle>{booking.airline || "Airline booking"}</CardTitle>
                      <p className="mt-1 text-sm text-slate-600">
                        {[booking.origin, booking.destination].filter(Boolean).join(" → ") || "Itinerary pending"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline">Payment: {String(booking.payment_status).replaceAll("_", " ")}</Badge>
                      <Badge variant="outline">Booking: {String(booking.booking_status).replaceAll("_", " ")}</Badge>
                      <Badge variant="outline">Ticket: {String(booking.ticket_status).replaceAll("_", " ")}</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-4">
                  <div><p className="text-xs uppercase text-slate-500">Departure</p><p className="mt-1 font-medium">{displayDate(booking.departure)}</p></div>
                  <div><p className="text-xs uppercase text-slate-500">Booking reference</p><p className="mt-1 font-medium">{booking.booking_reference || "Pending"}</p></div>
                  <div><p className="text-xs uppercase text-slate-500">{["paid", "refund_pending", "partially_refunded", "refunded"].includes(booking.payment_status) ? "Amount paid" : "Total payable"}</p><p className="mt-1 font-medium">{booking.currency} {Number(booking.customer_amount).toFixed(2)}</p></div>
                  <div className="sm:text-right"><Button asChild size="sm"><Link href={`/portal/bookings/${booking.id}`}>View booking</Link></Button></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="mt-8">
            <CardContent className="p-8 text-center">
              <p className="text-slate-600">You do not have any flight bookings yet.</p>
              <Button asChild className="mt-5"><Link href="/flights/search">Search flights</Link></Button>
            </CardContent>
          </Card>
        )}
      </div>
    </section>
  );
}
