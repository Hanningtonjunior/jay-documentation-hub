"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock3, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

type Booking = {
  id: string;
  status: string;
  paymentStatus: string;
  bookingStatus: string;
  ticketStatus: string;
  airline?: string | null;
  origin?: string | null;
  destination?: string | null;
  departure?: string | null;
  arrival?: string | null;
  flightNumbers: string[];
  operatingCarriers: string[];
  passengers: Array<{ firstName: string; lastName: string; passengerType: string }>;
  bookingReference?: string | null;
  ticketNumbers: string[];
  amountPaid: number | null;
  totalPayable: number;
  currency: string;
  cancellationStatus?: string | null;
  refundStatus?: string | null;
};

type SessionResponse = {
  paymentStatus?: string;
  booking?: Booking;
  message?: string;
};

const finalStatuses = new Set(["booked", "ticketed", "cancelled", "refunded"]);

function displayDate(value?: string | null) {
  return value ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "Not available";
}

function PaymentSuccessContent() {
  const sessionId = useSearchParams().get("session_id");
  const [data, setData] = useState<SessionResponse | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sessionId) {
      setError("The payment session ID is missing.");
      return;
    }

    let cancelled = false;
    let timer: number | undefined;
    async function load() {
      try {
        const response = await fetch(
          `/api/payments/session?session_id=${encodeURIComponent(sessionId!)}`,
          { cache: "no-store" },
        );
        const json = (await response.json()) as SessionResponse;
        if (cancelled) return;
        if (!response.ok) {
          setError(json.message || "Unable to load the booking.");
          return;
        }
        setData(json);
        if (json.booking && !finalStatuses.has(json.booking.bookingStatus) && json.booking.bookingStatus !== "booking_failed" && json.booking.bookingStatus !== "manual_review") {
          timer = window.setTimeout(load, 2_500);
        }
      } catch {
        if (!cancelled) setError("Unable to load the booking.");
      }
    }
    void load();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [sessionId]);

  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-20 text-center">
        <h1 className="text-3xl font-bold text-slate-900">Booking status unavailable</h1>
        <p className="mt-4 text-slate-600">{error}</p>
        <Button asChild className="mt-8"><Link href="/portal">Open dashboard</Link></Button>
      </main>
    );
  }

  const booking = data?.booking;
  if (!booking) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-20 text-center">
        <Clock3 className="mx-auto h-12 w-12 animate-pulse text-sky-600" />
        <h1 className="mt-5 text-3xl font-bold">Verifying payment</h1>
        <p className="mt-3 text-slate-600">We are loading your persisted booking status.</p>
      </main>
    );
  }

  const confirmed = booking.bookingStatus === "booked";
  const paymentVerified = ["paid", "refund_pending", "partially_refunded", "refunded"].includes(booking.paymentStatus);
  return (
    <main className="mx-auto max-w-4xl px-5 py-14 print:py-4">
      <section className="rounded-3xl border bg-white p-6 shadow-xl sm:p-10 print:border-0 print:shadow-none">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            {confirmed ? <CheckCircle2 className="h-12 w-12 text-green-600" /> : <Clock3 className="h-12 w-12 text-amber-600" />}
            <h1 className="mt-4 text-3xl font-bold text-slate-900">
              {confirmed ? "Booking confirmed" : paymentVerified ? "Payment received — booking pending" : "Payment verification in progress"}
            </h1>
            <p className="mt-2 text-slate-600">
              {confirmed
                ? "Your airline order was created successfully."
                : paymentVerified
                  ? "Your payment was verified. We are finalizing the airline booking and will email you when it is confirmed."
                  : "Stripe will notify us securely. This page alone does not mark your payment as paid."}
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold uppercase tracking-wide text-slate-700">
            Payment: {booking.paymentStatus.replaceAll("_", " ")} · Booking: {booking.bookingStatus.replaceAll("_", " ")} · Ticket: {booking.ticketStatus.replaceAll("_", " ")}
          </span>
        </div>

        <div className="mt-8 grid gap-5 rounded-2xl bg-slate-50 p-6 sm:grid-cols-2">
          <div><p className="text-sm text-slate-500">Airline</p><p className="font-semibold">{booking.airline || "Pending"}</p></div>
          <div><p className="text-sm text-slate-500">Route</p><p className="font-semibold">{[booking.origin, booking.destination].filter(Boolean).join(" → ") || "Pending"}</p></div>
          <div><p className="text-sm text-slate-500">Departure</p><p className="font-semibold">{displayDate(booking.departure)}</p></div>
          <div><p className="text-sm text-slate-500">Arrival</p><p className="font-semibold">{displayDate(booking.arrival)}</p></div>
          <div><p className="text-sm text-slate-500">Flight numbers</p><p className="font-semibold">{booking.flightNumbers.join(", ") || "Pending"}</p></div>
          <div><p className="text-sm text-slate-500">Booking reference / PNR</p><p className="font-semibold">{booking.bookingReference || "Pending"}</p></div>
          <div><p className="text-sm text-slate-500">Ticket numbers</p><p className="font-semibold">{booking.ticketNumbers.join(", ") || (booking.ticketStatus === "pending" ? "Ticket issuance pending" : "Not issued")}</p></div>
          <div><p className="text-sm text-slate-500">{booking.amountPaid == null ? "Total payable" : "Amount paid"}</p><p className="font-semibold">{booking.currency} {(booking.amountPaid ?? booking.totalPayable).toFixed(2)}</p></div>
        </div>

        <div className="mt-7">
          <h2 className="text-lg font-bold">Passengers</h2>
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
          <Button type="button" variant="outline" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" />Print itinerary</Button>
          <Button asChild><Link href={`/portal/bookings/${booking.id}`}>View dashboard booking</Link></Button>
        </div>
      </section>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl py-20 text-center">Loading booking…</main>}>
      <PaymentSuccessContent />
    </Suspense>
  );
}
