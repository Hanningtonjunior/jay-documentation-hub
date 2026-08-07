"use client";

import { PlaneTakeoff, PlaneLanding, Users, CreditCard } from "lucide-react";
import type { FlightLocation, FlightOffer } from "@/components/flights/FlightCard";

interface Props {
  offer: FlightOffer | null;
  adults: number;
  children: number;
}

function airportCode(location?: FlightLocation | string) {
  return typeof location === "string"
    ? location
    : location?.iata_code || "---";
}

export default function BookingSummary({
  offer,
  adults,
  children,
}: Props) {
  const airline = offer?.owner?.name || "Airline";

  const slice = offer?.slices?.[0];

  const origin = airportCode(slice?.origin);
  const destination = airportCode(slice?.destination);

  const departure =
    slice?.segments?.[0]?.departing_at?.substring(0, 10) ||
    "N/A";

  const total =
    offer?.total_amount || "0.00";

  const currency =
    offer?.total_currency || "USD";

  return (
    <aside className="sticky top-24 rounded-2xl border bg-white p-6 shadow-lg">

      <h2 className="mb-6 text-xl font-bold">
        Booking Summary
      </h2>

      <div className="space-y-5">

        <div>

          <p className="text-sm text-slate-500">
            Airline
          </p>

          <p className="font-semibold">
            {airline}
          </p>

        </div>

        <div className="flex items-center justify-between">

          <div>

            <PlaneTakeoff className="mb-1 h-5 w-5 text-sky-600" />

            <div className="font-semibold">
              {origin}
            </div>

          </div>

          <div className="h-px flex-1 bg-slate-300 mx-3" />

          <div className="text-right">

            <PlaneLanding className="mb-1 ml-auto h-5 w-5 text-sky-600" />

            <div className="font-semibold">
              {destination}
            </div>

          </div>

        </div>

        <div>

          <p className="text-sm text-slate-500">
            Departure
          </p>

          <p>{departure}</p>

        </div>

        <div className="flex items-center gap-3">

          <Users className="h-5 w-5 text-sky-600" />

          <span>
            {adults} Adult{adults > 1 ? "s" : ""}
            {children > 0 &&
              ` • ${children} Child${children > 1 ? "ren" : ""}`}
          </span>

        </div>

        <hr />

        <div className="flex justify-between text-sm">

          <span>Flight Price</span>

          <span>
            {currency} {total}
          </span>

        </div>

        <div className="flex justify-between text-sm">

          <span>Taxes & Fees</span>

          <span>Included</span>

        </div>

        <div className="flex justify-between text-sm">

          <span>Service Fee</span>

          <span>Included</span>

        </div>

        <hr />

        <div className="flex items-center justify-between text-xl font-bold">

          <span>Total</span>

          <span className="text-sky-700">
            {currency} {total}
          </span>

        </div>

      </div>

      <div className="mt-8 rounded-xl bg-sky-50 p-4">

        <div className="flex items-center gap-2">

          <CreditCard className="h-5 w-5 text-sky-600" />

          <span className="font-medium">
            Secure payment powered by Stripe
          </span>

        </div>

      </div>

    </aside>
  );
}
