"use client";

interface Props {
  value: string;
  onChange: (value: string) => void;
}

const trips = [
  {
    value: "one_way",
    label: "One Way",
  },
  {
    value: "round_trip",
    label: "Round Trip",
  },
  {
    value: "multi_city",
    label: "Multi City",
  },
];

export default function TripSelector({
  value,
  onChange,
}: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {trips.map((trip) => (
        <button
          key={trip.value}
          type="button"
          onClick={() => onChange(trip.value)}
          className={`rounded-xl px-5 py-2 text-sm font-semibold transition-all duration-300

          ${
            value === trip.value
              ? "bg-sky-600 text-white shadow-lg"
              : "border border-slate-300 bg-white hover:bg-slate-100"
          }
          `}
        >
          {trip.label}
        </button>
      ))}
    </div>
  );
}