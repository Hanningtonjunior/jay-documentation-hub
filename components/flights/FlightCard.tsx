"use client";

import { PlaneTakeoff, PlaneLanding, Clock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface FlightOffer {
  id: string;

  owner?: {
    name?: string;
  };

  total_amount?: string;

  total_currency?: string;

  slices?: FlightSlice[];
  raw_offer?: FlightOffer;
  raw?: unknown;
  passengers?: FlightPassenger[];
  [key: string]: unknown;
}

export interface FlightLocation {
  iata_code?: string;
  city_name?: string;
  name?: string;
}

export interface FlightBaggage {
  type?: string;
  quantity?: number;
}

export interface FlightCabin {
  marketing_name?: string;
  amenities?: {
    wifi?: { available?: boolean };
    power?: { available?: boolean };
  };
}

export interface FlightPassenger {
  cabin?: FlightCabin;
  cabin_class_marketing_name?: string;
  baggages?: FlightBaggage[];
}

export interface FlightSegment {
  id: string;
  origin: FlightLocation;
  destination: FlightLocation;
  departing_at: string;
  arriving_at: string;
  duration: string;
  marketing_carrier: {
    name: string;
    iata_code?: string;
    logo_symbol_url?: string;
  };
  marketing_carrier_flight_number?: string;
  aircraft?: { name?: string };
  passengers?: FlightPassenger[];
}

export interface FlightSlice {
  origin?: FlightLocation | string;
  destination?: FlightLocation | string;
  segments: FlightSegment[];
  duration?: string;
  fare_brand_name?: string;
}

interface Props {
  offer: FlightOffer;
  onBook: (offer: FlightOffer) => void;
}

export default function FlightCard({
  offer,
  onBook,
}: Props) {
  const airline =
    offer.owner?.name || "Airline";

  const slice = offer.slices?.[0];

  const origin = typeof slice?.origin === "string"
    ? slice.origin
    : slice?.origin?.iata_code || "---";

  const destination = typeof slice?.destination === "string"
    ? slice.destination
    : slice?.destination?.iata_code || "---";

  const departure =
    slice?.segments?.[0]?.departing_at
      ?.substring(11, 16) || "--:--";

  const arrival =
    slice?.segments?.[
      slice.segments.length - 1
    ]?.arriving_at?.substring(11, 16) ||
    "--:--";

  const stops =
    Math.max(
      (slice?.segments?.length || 1) - 1,
      0
    );

  return (
    <div
      className="
      rounded-2xl
      border
      bg-white
      p-6
      shadow-sm
      transition-all
      duration-300
      hover:-translate-y-1
      hover:shadow-xl
      "
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">

        <div className="space-y-2">

          <div className="text-xl font-bold">
            {airline}
          </div>

          <div className="flex items-center gap-4 text-slate-600">

            <PlaneTakeoff
              className="h-5 w-5 text-sky-600"
            />

            <span className="font-semibold">
              {origin}
            </span>

            <ArrowRight
              className="h-4 w-4"
            />

            <span className="font-semibold">
              {destination}
            </span>

            <PlaneLanding
              className="h-5 w-5 text-sky-600"
            />

          </div>

          <div className="flex gap-6 text-sm text-slate-500">

            <span>
              Departure
              <br />
              <strong>{departure}</strong>
            </span>

            <span>
              Arrival
              <br />
              <strong>{arrival}</strong>
            </span>

            <span className="flex items-center gap-1">
              <Clock
                className="h-4 w-4"
              />
              {stops === 0
                ? "Direct"
                : `${stops} Stop`}
            </span>

          </div>

        </div>

        <div className="text-right">

          <div className="text-sm text-slate-500">
            Total Price
          </div>

          <div className="mb-4 text-3xl font-bold text-sky-700">

            {offer.total_currency}

            {" "}

            {offer.total_amount}

          </div>

          <Button
            onClick={() => onBook(offer)}
            className="w-full rounded-xl"
          >
            Book Flight
          </Button>

        </div>

      </div>
    </div>
  );
}
