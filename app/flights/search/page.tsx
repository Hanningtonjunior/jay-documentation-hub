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
    const today = new Date().toISOString().slice(0, 10);
    if (origin.iata === destination.iata) {
      alert("Origin and destination must be different.");
      return;
    }
    if (departureDate < today) {
      alert("Departure date cannot be in the past.");
      return;
    }
    if (tripType === "round_trip" && (!returnDate || returnDate < departureDate)) {
      alert("Select a return date on or after departure.");
      return;
    }

    setLoading(true);

    try {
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

      const parsedResponse: unknown = await response.json().catch(() => ({}));
const json = isRecord(parsedResponse) ? parsedResponse : {};

      if (!response.ok) {
        alert(json.message || "Search failed.");
        return;
      }

      const nextOffers = (
        Array.isArray(json.offers) ? json.offers.filter(isFlightOffer) : []
      );

      setOffers(nextOffers);
    } catch (error) {
      console.error(error);
      alert("Unable to search flights.");
    } finally {
      setLoading(false);
    }
  }

  function bookFlight(offer: FlightOffer) {
    sessionStorage.setItem("selectedOfferId", offer.id);
    // The API returns the complete Duffel offer, including the exact passenger
    // IDs. Supplier pricing remains separately persisted on the server.
    sessionStorage.setItem("selectedOffer", JSON.stringify(offer));
    sessionStorage.removeItem("bookingPassengers");
    sessionStorage.removeItem("bookingExtras");
    sessionStorage.setItem("checkoutAttemptId", crypto.randomUUID());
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
                min={new Date().toISOString().slice(0, 10)}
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
                  min={departureDate || new Date().toISOString().slice(0, 10)}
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
