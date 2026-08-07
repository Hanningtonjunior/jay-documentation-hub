"use client";

import { useEffect, useState } from "react";

type SeatMap = {
  id: string;
};

export default function ExtrasSelector() {
  const [loading, setLoading] = useState(true);
  const [seatMaps, setSeatMaps] = useState<SeatMap[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadSeatMaps() {
      try {
        const savedOffer = sessionStorage.getItem("selectedOffer");

if (!savedOffer) {
  setError("No flight has been selected.");
  setLoading(false);
  return;
}

const offer = JSON.parse(savedOffer);
const offerId = offer.id;

        const res = await fetch("/api/flights/seat-maps", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ offerId }),
        });

        const json = await res.json();

        if (!res.ok) {
  if (
  json?.errors?.[0]?.code === "seat_map_unavailable"
) {
  setSeatMaps([]);
  setError("");
  return;
}

  throw new Error(
    JSON.stringify(json, null, 2)
  );
}

        setSeatMaps(Array.isArray(json.seatMaps) ? json.seatMaps : []);
      } catch (err) {
        console.error(err);

setError(
  err instanceof Error
    ? err.message
    : "Unknown error"
);
      } finally {
        setLoading(false);
      }
    }

    loadSeatMaps();
  }, []);

  return (
    <div className="rounded-2xl bg-white p-6 shadow-lg">
      <h2 className="mb-6 text-2xl font-bold">
        Airline Extras
      </h2>

      {loading && (
        <p className="text-slate-500">
          Loading airline services...
        </p>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && seatMaps.length === 0 && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <h3 className="font-semibold">
            Seat Selection
          </h3>

          <p className="mt-2 text-sm text-slate-600">
            Seat selection is not available for this itinerary.
            If the airline supports online seat selection,
            you may be able to choose your seat after booking.
          </p>
        </div>
      )}

      {!loading && seatMaps.length > 0 && (
        <div className="space-y-4">
          <div className="rounded-lg border border-green-200 bg-green-50 p-4">
            <h3 className="font-semibold text-green-700">
              Seat maps available
            </h3>

            <p className="mt-2 text-sm">
              {seatMaps.length} seat map(s) returned by Duffel.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}