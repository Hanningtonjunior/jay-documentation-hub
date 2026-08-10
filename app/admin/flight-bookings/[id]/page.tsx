import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminBookingActions } from "@/components/admin/AdminBookingActions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth";
import type { FlightBookingRecord } from "@/lib/flight-bookings";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

function value(input: unknown) {
  if (input == null || input === "") return "—";
  if (Array.isArray(input)) return input.join(", ") || "—";
  return String(input);
}

export default async function AdminFlightBookingDetail({ params }: Props) {
  await requireAdmin();
  const { id } = await params;
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from("flight_bookings").select("*").eq("id", id).maybeSingle();
  if (error || !data) notFound();
  const booking = data as FlightBookingRecord;

  const [invoiceResult, paymentResult, orderResult, auditResult] = await Promise.all([
    supabase.from("invoices").select("*").eq("id", booking.invoice_id).maybeSingle(),
    supabase.from("payments").select("*").eq("flight_booking_id", booking.id).maybeSingle(),
    supabase.from("duffel_orders").select("*").eq("flight_booking_id", booking.id).maybeSingle(),
    supabase.from("audit_logs").select("*").eq("entity_table", "flight_bookings").eq("entity_id", booking.id).order("created_at", { ascending: false }).limit(50),
  ]);

  const ambiguous = Boolean(booking.booking_error?.outcome_may_be_ambiguous);
  const canRetry = booking.status === "payment_received_booking_pending" && !booking.duffel_order_id && !ambiguous;
  const canResend = Boolean(booking.duffel_order_id);
  const passengers = Array.isArray(booking.passenger_payload) ? booking.passenger_payload : [];

  return (
    <section className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <Badge>Protected Admin</Badge>
            <h1 className="mt-4 text-3xl font-bold">Flight booking</h1>
            <p className="mt-2 text-slate-600">{booking.id}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="outline"><Link href="/admin/flight-bookings">All bookings</Link></Button>
          </div>
        </div>

        {ambiguous ? (
          <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-5 text-amber-900">
            Duffel&apos;s response was ambiguous. Check the Duffel dashboard/support for an existing order before any retry.
          </div>
        ) : null}

        <div className="mt-6"><AdminBookingActions bookingId={booking.id} canRetry={canRetry} canResend={canResend} /></div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Booking and itinerary</CardTitle></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {[
                ["Status", booking.status], ["Airline", booking.airline], ["Route", [booking.origin, booking.destination].filter(Boolean).join(" → ")],
                ["Departure", booking.departure], ["Arrival", booking.arrival], ["Flight numbers", booking.flight_numbers],
                ["PNR", booking.booking_reference], ["Ticket numbers", booking.ticket_numbers], ["Duffel offer", booking.duffel_offer_id],
                ["Duffel order", booking.duffel_order_id], ["Cancellation", booking.cancellation_status], ["Refund", booking.refund_status],
              ].map(([label, item]) => <div key={String(label)}><p className="text-xs uppercase text-slate-500">{String(label)}</p><p className="mt-1 break-all font-medium">{value(item)}</p></div>)}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Payment and margin</CardTitle></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {[
                ["Customer", booking.customer_email], ["Currency", booking.currency], ["Supplier amount", booking.supplier_amount],
                ["Customer amount", booking.customer_amount], ["Markup / profit", booking.markup_amount], ["Invoice", booking.invoice_id],
                ["Stripe session", booking.stripe_session_id], ["Payment intent", booking.stripe_payment_intent_id],
                ["Invoice status", invoiceResult.data?.status], ["Payment status", paymentResult.data?.status],
                ["Duffel ledger status", orderResult.data?.status],
              ].map(([label, item]) => <div key={String(label)}><p className="text-xs uppercase text-slate-500">{String(label)}</p><p className="mt-1 break-all font-medium">{value(item)}</p></div>)}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Passengers</CardTitle></CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              {passengers.map((passenger, index) => (
                <div key={index} className="rounded-xl border p-4">
                  <p className="font-semibold">{value(passenger.firstName)} {value(passenger.lastName)}</p>
                  <p className="mt-2 text-sm text-slate-600">{value(passenger.passengerType)} · {value(passenger.dateOfBirth)} · {value(passenger.gender)}</p>
                  <p className="mt-1 text-sm text-slate-600">{value(passenger.contactEmail)} · {value(passenger.contactPhone)}</p>
                  <p className="mt-1 text-sm text-slate-600">Passport: {value(passenger.passportNumber)} · expires {value(passenger.passportExpiry)}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          {booking.booking_error ? (
            <Card className="lg:col-span-2">
              <CardHeader><CardTitle>Failure state</CardTitle></CardHeader>
              <CardContent><pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs text-slate-100">{JSON.stringify(booking.booking_error, null, 2)}</pre></CardContent>
            </Card>
          ) : null}

          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Audit trail</CardTitle></CardHeader>
            <CardContent>
              {auditResult.data?.length ? auditResult.data.map((entry) => (
                <div key={entry.id} className="border-b py-3 last:border-b-0">
                  <p className="font-medium">{entry.action}</p>
                  <p className="text-sm text-slate-500">{entry.created_at}</p>
                </div>
              )) : <p className="text-slate-600">No audit entries yet.</p>}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
