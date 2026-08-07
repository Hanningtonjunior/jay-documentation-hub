"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Plane, User, ShoppingBag, Shield } from "lucide-react";
import type { FlightOffer } from "@/components/flights/FlightCard";

const EXTRA_NAMES: Record<string, string> = {
  bag: "Extra Checked Bag",
  seat: "Premium Seat",
  insurance: "Travel Insurance",
  transfer: "Airport Transfer",
  lounge: "Lounge Access",
  flex: "Flexible Ticket",
};

export default function ReviewBooking() {
  const [offer, setOffer] = useState<FlightOffer | null>(null);
  const [passengers, setPassengers] = useState<Array<{
    firstName?: string;
    lastName?: string;
    passportNumber?: string;
    email?: string;
  }>>([]);
  const [extras, setExtras] = useState<string[]>([]);

  useEffect(() => {
    function load() {
      const selected = sessionStorage.getItem("selectedOffer");
      const savedPassengers = sessionStorage.getItem("bookingPassengers");
      const savedExtras = sessionStorage.getItem("bookingExtras");

      if (selected) setOffer(JSON.parse(selected) as FlightOffer);
      if (savedPassengers) setPassengers(JSON.parse(savedPassengers));
      if (savedExtras) setExtras(JSON.parse(savedExtras));
    }

    load();

    window.addEventListener("storage", load);
    window.addEventListener("passenger-updated", load);

    return () => {
      window.removeEventListener("storage", load);
      window.removeEventListener("passenger-updated", load);
    };
  }, []);

  if (!offer) return null;

  return (
    <section className="rounded-2xl bg-white p-6 shadow-xl">

      <h2 className="mb-6 text-2xl font-bold">
        Review Booking
      </h2>

      {/* Flight */}

      {/* Flight */}

<div className="rounded-xl border p-5">

  <div className="mb-4 flex items-center gap-2">
    <Plane size={18} />
    <h3 className="font-semibold">
      Flight Summary
    </h3>
  </div>

  {offer.slices?.map((slice, sliceIndex) => (
    <div key={sliceIndex} className="space-y-4">

      {slice.segments.map((segment, index) => (
        <div
          key={segment.id}
          className="rounded-lg bg-slate-50 p-4"
        >

          <div className="flex items-center justify-between">

            <div>

              <p className="font-semibold">
                {segment.origin.iata_code}
                {" → "}
                {segment.destination.iata_code}
              </p>

              <p className="text-sm text-slate-500">
                {segment.origin.name}
              </p>

              <p className="text-sm text-slate-500">
                {segment.destination.name}
              </p>

            </div>

            <div className="text-right">

              <p className="font-semibold">
                {segment.marketing_carrier.name}
              </p>

              <p className="text-sm text-slate-500">
                {segment.marketing_carrier.iata_code}
                {" "}
                {segment.marketing_carrier_flight_number}
              </p>

            </div>

          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">

            <div>

              <p className="text-slate-500">
                Aircraft
              </p>

              <p className="font-medium">
                {segment.aircraft?.name}
              </p>

            </div>

            <div>

              <p className="text-slate-500">
                Cabin
              </p>

              <p className="font-medium">
                {segment.passengers?.[0]
                  ?.cabin_class_marketing_name}
              </p>

            </div>

            <div>

              <p className="text-slate-500">
                Departure
              </p>

              <p className="font-medium">
                {new Date(
                  segment.departing_at
                ).toLocaleString()}
              </p>

            </div>

            <div>

              <p className="text-slate-500">
                Arrival
              </p>

              <p className="font-medium">
                {new Date(
                  segment.arriving_at
                ).toLocaleString()}
              </p>

            </div>

          </div>

          {index < slice.segments.length - 1 && (
            <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3">

              <p className="font-semibold">
                Layover
              </p>

              <p className="text-sm">
                {segment.destination.city_name}
                {" ("}
                {segment.destination.iata_code}
                {")"}
              </p>

            </div>
          )}

        </div>
      ))}

    </div>
  ))}

</div>

      {/* Passengers */}

      <div className="mt-5 rounded-xl border p-5">

        <div className="mb-3 flex items-center gap-2">
          <User size={18} />
          <h3 className="font-semibold">
            Passenger Details
          </h3>
        </div>

        {passengers.length === 0 ? (
          <p className="text-sm text-slate-500">
            No passenger added yet.
          </p>
        ) : (
          passengers.map((p, index) => (
            <div
              key={index}
              className="mb-3 rounded-lg bg-slate-50 p-3"
            >
              <p className="font-semibold">
                {p.firstName} {p.lastName}
              </p>

              <p className="text-sm text-slate-500">
                Passport: {p.passportNumber}
              </p>

              <p className="text-sm text-slate-500">
                {p.email}
              </p>
            </div>
          ))
        )}

      </div>

      {/* Extras */}

      <div className="mt-5 rounded-xl border p-5">

        <div className="mb-3 flex items-center gap-2">
          <ShoppingBag size={18} />
          <h3 className="font-semibold">
            Extras
          </h3>
        </div>

        {extras.length === 0 ? (
          <p className="text-sm text-slate-500">
            No extras selected.
          </p>
        ) : (
          extras.map((extra) => (
            <p key={extra}>
              • {EXTRA_NAMES[extra]}
            </p>
          ))
        )}

      </div>

      {/* Fare */}

      <div className="mt-5 rounded-xl border p-5">

        <div className="mb-3 flex items-center gap-2">
          <Shield size={18} />
          <h3 className="font-semibold">
            Fare Status
          </h3>
        </div>

        <div className="flex items-center gap-2 text-green-600">
          <CheckCircle2 size={18} />
          Fare confirmed
        </div>

      </div>

    </section>
  );
}
