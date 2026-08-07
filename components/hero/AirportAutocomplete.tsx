"use client";

import { useEffect, useRef, useState } from "react";
import { Plane, X, MapPin } from "lucide-react";
import { useAirportSearch, Airport } from "@/hooks/useAirportSearch";

interface Props {
  label?: string;
  placeholder?: string;
  className?: string;
  defaultValue?: string;
  onSelect?: (airport: Airport) => void;
}

export default function AirportAutocomplete({
  label = "Airport",
  placeholder = "Search airport, city or IATA...",
  className = "",
  defaultValue = "",
  onSelect,
}: Props) {
  const { query, setQuery, results } = useAirportSearch();

  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(-1);

  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (defaultValue) setQuery(defaultValue);
  }, [defaultValue, setQuery]);

  useEffect(() => {
    setOpen(query.length >= 2);
  }, [query]);

  useEffect(() => {
    function outside(e: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", outside);

    return () =>
      document.removeEventListener("mousedown", outside);
  }, []);

  function choose(airport: Airport) {
    setQuery(`${airport.city} (${airport.iata})`);
    setOpen(false);
    setSelected(-1);
    onSelect?.(airport);
  }

  function clear() {
    setQuery("");
    setOpen(false);
    setSelected(-1);
    inputRef.current?.focus();
  }

  return (
    <div
      ref={wrapperRef}
      className={`relative w-full ${className}`}
    >
      {label && (
        <label className="mb-2 block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}

      <div className="relative">
        <input
          ref={inputRef}
          value={query}
          placeholder={placeholder}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelected(-1);
          }}
          onFocus={() => {
            if (query.length >= 2) {
              setOpen(true);
            }
          }}
          className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 pr-10 text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
        />

        {query && (
          <button
            type="button"
            onClick={clear}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
          {results.length > 0 ? (
            results.map((airport, index) => (
              <button
                key={airport.iata}
                type="button"
                onMouseEnter={() => setSelected(index)}
                onClick={() => choose(airport)}
                className={`flex w-full items-center gap-4 px-4 py-3 text-left transition ${
                  selected === index
                    ? "bg-sky-100"
                    : "hover:bg-slate-50"
                }`}
              >
                <Plane
                  className="text-sky-500"
                  size={18}
                />

                <div className="flex-1 overflow-hidden">
                  <div className="truncate font-semibold text-slate-900">
                    {airport.name}
                  </div>

                  <div className="truncate text-sm text-slate-500">
                    {airport.city}, {airport.country}
                  </div>
                </div>

                <div className="rounded-lg bg-sky-100 px-2 py-1 text-xs font-bold text-sky-700">
                  {airport.iata}
                </div>
              </button>
            ))
          ) : (
            <div className="p-6 text-center text-slate-500">
              <MapPin
                className="mx-auto mb-2"
                size={22}
              />
              No airports found.
            </div>
          )}
        </div>
      )}
    </div>
  );
}