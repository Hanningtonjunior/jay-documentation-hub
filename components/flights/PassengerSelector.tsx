"use client";

interface Props {
  adults: number;
  childCount: number;

  setAdults: (n: number) => void;
  setChildCount: (n: number) => void;
}

export default function PassengerSelector({
  adults,
  childCount,
  setAdults,
  setChildCount,
}: Props) {
  return (
    <div className="grid grid-cols-2 gap-4">

      <div>

        <label className="mb-2 block text-sm font-medium">
          Adults
        </label>

        <input
          type="number"
          min={1}
          max={9}
          value={adults}
          onChange={(e) =>
            setAdults(Number(e.target.value))
          }
          className="
          h-12
          w-full
          rounded-xl
          border
          border-slate-300
          px-4
          "
        />

      </div>

      <div>

        <label className="mb-2 block text-sm font-medium">
          Children
        </label>

        <input
          type="number"
          min={0}
          max={9}
          value={childCount}
          onChange={(e) =>
            setChildCount(Number(e.target.value))
          }
          className="
          h-12
          w-full
          rounded-xl
          border
          border-slate-300
          px-4
          "
        />

      </div>

    </div>
  );
}
