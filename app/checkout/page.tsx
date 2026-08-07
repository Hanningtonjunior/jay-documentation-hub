"use client";

import CheckoutSummary from "@/components/checkout/CheckoutSummary";
import FlightItinerary from "@/components/checkout/FlightItinerary";
import PassengerCard from "@/components/checkout/PassengerCard";
import ExtrasSelector from "@/components/checkout/ExtrasSelector";
import ReviewBooking from "@/components/checkout/ReviewBooking";

export default function CheckoutPage() {
  return (
    <main className="min-h-screen bg-slate-100 py-10">
      <div className="mx-auto max-w-7xl px-5">

        <h1 className="mb-8 text-4xl font-bold">
          Checkout
        </h1>

        <div className="grid gap-8 lg:grid-cols-[1.7fr_1fr]">

          <div className="space-y-6">

            <FlightItinerary />

            <PassengerCard />

            <ExtrasSelector />

            <ReviewBooking />

          </div>

          <CheckoutSummary />

        </div>

      </div>
    </main>
  );
}