"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import AirportAutocomplete from "@/components/hero/AirportAutocomplete";
import type { Airport } from "@/hooks/useAirportSearch";

import TripSelector from "@/components/flights/TripSelector";
import PassengerSelector from "@/components/flights/PassengerSelector";
import CabinSelector from "@/components/flights/CabinSelector";
import FlightResults from "@/components/flights/FlightResults";

import type { FlightOffer } from "@/components/flights/FlightCard";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFlightOffer(value: unknown): value is FlightOffer {
  return isRecord(value) && typeof value.id === "string";
}

export default function FlightSearchPage() {
  const router = useRouter();

  const [tripType, setTripType] = useState("round_trip");

  const [origin, setOrigin] = useState<Airport | null>(null);
  const [destination, setDestination] = useState<Airport | null>(null);

  const [departureDate, setDepartureDate] = useState("");
  const [returnDate, setReturnDate] = useState("");

  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);

  const [cabinClass, setCabinClass] = useState("economy");

  const [loading, setLoading] = useState(false);

  const [offers, setOffers] = useState<FlightOffer[]>([]);

  async function searchFlights() {
    if (!origin || !destination) {
      alert("Please select both airports.");
      return;
    }

    if (!departureDate) {
      alert("Please select a departure date.");
      return;
    }

    setLoading(true);

   console.log({
  origin,
  destination,
});
    try {
      console.log("Origin object:", origin);
console.log("Destination object:", destination);

console.log("Payload:", {
  origin: origin?.iata,
  destination: destination?.iata,
});
      const response = await fetch("/api/flights/offers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tripType,
          origin: origin.iata,
          destination: destination.iata,
          departureDate,
          returnDate,
          adults,
          children,
          cabinClass,
        }),
      });

      const text = await response.text();

console.log(text);

const parsedResponse: unknown = text ? JSON.parse(text) : {};
const json = isRecord(parsedResponse) ? parsedResponse : {};

      if (!response.ok) {
        alert(json.message || "Search failed.");
        return;
      }

      const offers = (
        Array.isArray(json.offers) ? json.offers.filter(isFlightOffer) : []
      ).map((offer) => ({
  ...offer,
  raw_offer: offer,
  raw: json.raw,
}));

setOffers(offers);
    } catch (error) {
      console.error(error);
      alert("Unable to search flights.");
    } finally {
      setLoading(false);
    }
  }

  function bookFlight(offer: FlightOffer) {
  sessionStorage.setItem("selectedOfferId", offer.id);

  sessionStorage.setItem(
    "selectedOffer",
    JSON.stringify(offer.raw_offer ?? offer)
  );

  router.push("/checkout");
}
  return (
    <section className="bg-slate-50 py-16">
      <div className="mx-auto max-w-7xl px-5">
        <h1 className="mb-8 text-5xl font-bold">
          Search Flights
        </h1>

        <Card className="mb-10 rounded-3xl p-8">
          <TripSelector
            value={tripType}
            onChange={setTripType}
          />

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <AirportAutocomplete
              label="Origin"
              placeholder="Search airport..."
              onSelect={setOrigin}
            />

            <AirportAutocomplete
              label="Destination"
              placeholder="Search airport..."
              onSelect={setDestination}
            />

            <div>
              <label className="mb-2 block font-medium">
                Departure
              </label>

              <input
                type="date"
                value={departureDate}
                onChange={(e) =>
                  setDepartureDate(e.target.value)
                }
                className="h-12 w-full rounded-xl border px-4"
              />
            </div>

            {tripType === "round_trip" && (
              <div>
                <label className="mb-2 block font-medium">
                  Return
                </label>

                <input
                  type="date"
                  value={returnDate}
                  onChange={(e) =>
                    setReturnDate(e.target.value)
                  }
                  className="h-12 w-full rounded-xl border px-4"
                />
              </div>
            )}
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <PassengerSelector
              adults={adults}
              childCount={children}
              setAdults={setAdults}
              setChildCount={setChildren}
            />

            <div>
              <label className="mb-2 block font-medium">
                Cabin Class
              </label>

              <CabinSelector
                value={cabinClass}
                onChange={setCabinClass}
              />
            </div>
          </div>

          <Button
            onClick={searchFlights}
            disabled={loading}
            className="mt-8 h-14 w-full rounded-2xl text-lg"
          >
            {loading
              ? "Searching..."
              : "Search Flights"}
          </Button>
        </Card>

        <FlightResults
          loading={loading}
          offers={offers}
          onBook={bookFlight}
        />
      </div>
    </section>
  );
}
