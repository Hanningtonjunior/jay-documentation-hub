"use client";

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export default function CabinSelector({
  value,
  onChange,
}: Props) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="
      h-12
      w-full
      rounded-xl
      border
      border-slate-300
      bg-white
      px-4
      text-sm
      font-medium
      "
    >
      <option value="economy">Economy</option>

      <option value="premium_economy">
        Premium Economy
      </option>

      <option value="business">
        Business
      </option>

      <option value="first">
        First
      </option>
    </select>
  );
}