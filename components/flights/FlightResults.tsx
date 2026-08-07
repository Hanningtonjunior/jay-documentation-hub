"use client";

import FlightCard, { FlightOffer } from "./FlightCard";
import LoadingSkeleton from "./LoadingSkeleton";

interface Props {
  loading: boolean;
  offers: FlightOffer[];
  onBook: (offer: FlightOffer) => void;
}

export default function FlightResults({
  loading,
  offers,
  onBook,
}: Props) {
  if (loading) {
    return <LoadingSkeleton />;
  }

  if (offers.length === 0) {
    return (
      <div className="rounded-2xl border bg-white p-16 text-center">
        <h2 className="mb-3 text-2xl font-bold">
          No flights yet
        </h2>

        <p className="text-slate-500">
          Search for flights to see live Duffel offers.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {offers.map((offer) => (
        <FlightCard
          key={offer.id}
          offer={offer}
          onBook={onBook}
        />
      ))}
    </div>
  );
}