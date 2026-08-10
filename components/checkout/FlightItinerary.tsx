"use client";

import { useEffect, useState } from "react";
import {
  Clock3,
  Luggage,
  Wifi,
  Plug,
  Armchair,
} from "lucide-react";
import type {
  FlightLocation,
  FlightOffer,
  FlightSegment,
} from "@/components/flights/FlightCard";

function cityName(location?: FlightLocation | string) {
  return typeof location === "string"
    ? location
    : location?.city_name || location?.iata_code || "Unknown airport";
}

export default function FlightItinerary() {
  const [offer, setOffer] = useState<FlightOffer | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem("selectedOffer");

    if (saved) {
      setOffer(JSON.parse(saved) as FlightOffer);
    }
  }, []);

  if (!offer) return null;

  const slice = offer.slices?.[0];

  if (!slice) return null;

function formatDuration(duration: string) {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);

  if (!match) return duration;

  const hours = match[1] || "0";
  const minutes = match[2] || "0";

  return `${hours}h ${minutes}m`;
}

function getLayover(current: FlightSegment, next?: FlightSegment) {
  if (!next) return null;

  const arrival = new Date(current.arriving_at);
  const departure = new Date(next.departing_at);

  const diff = departure.getTime() - arrival.getTime();

  const totalMinutes = Math.floor(diff / 60000);

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${hours}h ${minutes}m`;
}

  const bags =
    slice.segments?.[0]?.passengers?.[0]?.baggages || [];

  const checked =
    bags.find((b) => b.type === "checked");

  const carry =
    bags.find((b) => b.type === "carry_on");

  return (
    <section className="rounded-2xl bg-white p-6 shadow-xl">

      <div className="mb-8">

  <h2 className="text-2xl font-bold">
    Flight Itinerary
  </h2>

  <p className="text-slate-500">
    {cityName(slice.origin)} → {cityName(slice.destination)}
  </p>

</div>

      <div className="space-y-8">

        {slice.segments.map(
          (segment, index) => {

            const cabin =
              segment.passengers?.[0]?.cabin;

            return (

              <div
                key={segment.id}
                className="rounded-2xl border p-6"
              >

                <div className="flex items-center justify-between border-b pb-6">

  <div className="flex items-center gap-4">

    {/* Duffel returns carrier logo hosts dynamically, so they cannot be predeclared for Next Image. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img
      src={segment.marketing_carrier.logo_symbol_url}
      alt={segment.marketing_carrier.name}
      className="h-10 w-10 rounded-full"
    />

    <div>

      <h3 className="font-bold text-lg">
        {segment.marketing_carrier.name}
      </h3>

      <p className="text-sm text-slate-500">
        {segment.marketing_carrier.iata_code}
        {" "}
        {segment.marketing_carrier_flight_number}
      </p>

    </div>

  </div>

  <div className="text-right">

    <p className="font-semibold">
      {segment.aircraft?.name || "Aircraft information unavailable"}
    </p>

    <p className="text-sm text-slate-500">
      {segment.passengers?.[0]?.cabin?.marketing_name || "Cabin information unavailable"}
    </p>

  </div>

</div>

                <div className="mt-6 grid gap-4 md:grid-cols-3">

                  <div className="flex items-center gap-3">

                    <Clock3
                      className="text-blue-600"
                    />

                    <div>

                      <p className="font-semibold">

                        Duration

                      </p>

                      <p className="text-sm text-slate-500">

                        {formatDuration(segment.duration)}

                      </p>

                    </div>

                  </div>

                  <div className="flex items-center gap-3">

                    <Luggage
                      className="text-blue-600"
                    />

                    <div>

                      <p className="font-semibold">

                        Baggage

                      </p>

                      <p className="text-sm text-slate-500">

                        {checked?.quantity || 0}
                        {" "}
                        Checked ·
                        {" "}
                        {carry?.quantity || 0}
                        {" "}
                        Carry-on

                      </p>

                    </div>

                  </div>

                  <div className="flex items-center gap-3">

                    <Armchair
                      className="text-blue-600"
                    />

                    <div>

                      <p className="font-semibold">

                        Cabin

                      </p>

                      <p className="text-sm text-slate-500">

                        {cabin?.marketing_name}

                      </p>

                    </div>

                  </div>

                  <div className="flex items-center gap-3">

                    <Wifi
                      className="text-blue-600"
                    />

                    <div>

                      <p className="font-semibold">

                        Wi-Fi

                      </p>

                      <p className="text-sm text-slate-500">

                        {cabin?.amenities?.wifi
                          ?.available
                          ? "Available"
                          : "Not Available"}

                      </p>

                    </div>

                  </div>

                  <div className="flex items-center gap-3">

                    <Plug
                      className="text-blue-600"
                    />

                    <div>

                      <p className="font-semibold">

                        Power

                      </p>

                      <p className="text-sm text-slate-500">

                        {cabin?.amenities?.power
                          ?.available
                          ? "Available"
                          : "Not Available"}

                      </p>

                    </div>

                  </div>

                </div>

                {index < slice.segments.length - 1 && (() => {

  const nextSegment = slice.segments[index + 1];

  return (

    <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 p-4">

      <h4 className="font-semibold text-blue-900">
        Layover
      </h4>

      <p className="mt-1 text-sm text-slate-700">
        {segment.destination.city_name} ({segment.destination.iata_code})
      </p>

      <p className="text-sm text-slate-500">
        {getLayover(segment, nextSegment)}
      </p>

    </div>

  );

})()}

              </div>

            );
          }
        )}

      </div>

      <div className="mt-8 rounded-2xl bg-slate-100 p-5">

        <h3 className="text-lg font-bold">

          Journey Summary

        </h3>

        <div className="mt-4 grid gap-4 md:grid-cols-3">

          <div>

            <p className="text-sm text-slate-500">

              Total Duration

            </p>

            <p className="font-bold">

              {formatDuration(slice.duration || "")}

            </p>

          </div>

          <div>

            <p className="text-sm text-slate-500">

              Cabin

            </p>

            <p className="font-bold">

              {slice.fare_brand_name}

            </p>

          </div>

          <div>

            <p className="text-sm text-slate-500">

              Stops

            </p>

            <p className="font-bold">

              {slice.segments.length - 1}

            </p>

          </div>

        </div>

      </div>

    </section>
  );
}
