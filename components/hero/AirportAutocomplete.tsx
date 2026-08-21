"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LoaderCircle, MapPin, Plane, RotateCw, X } from "lucide-react";
import { useAirportSearch, type Airport } from "@/hooks/useAirportSearch";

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
  const {
    query,
    setQuery,
    results,
    loading,
    searching,
    error,
    retry,
    minimumLength,
  } = useAirportSearch();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const listboxId = `${inputId}-results`;

  useEffect(() => {
    if (defaultValue) setQuery(defaultValue);
  }, [defaultValue, setQuery]);

  useEffect(() => {
    setOpen(query.trim().length >= minimumLength);
  }, [minimumLength, query]);

  useEffect(() => {
    function outside(event: PointerEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
        setSelected(-1);
      }
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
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
    <div ref={wrapperRef} className={`relative w-full ${className}`}>
      {label ? (
        <label htmlFor={inputId} className="mb-2 block text-sm font-medium text-slate-700">
          {label}
        </label>
      ) : null}

      <div className="relative">
        <input
          id={inputId}
          ref={inputRef}
          value={query}
          placeholder={placeholder}
          onChange={(event) => {
            setQuery(event.target.value);
            setSelected(-1);
          }}
          onFocus={() => {
            if (query.trim().length >= minimumLength) setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
              setSelected(-1);
              return;
            }
            if (!open || !results.length) return;
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setSelected((index) => (index + 1) % results.length);
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setSelected((index) => (index <= 0 ? results.length - 1 : index - 1));
            } else if (event.key === "Enter" && selected >= 0) {
              event.preventDefault();
              choose(results[selected]);
            }
          }}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-activedescendant={selected >= 0 ? `${listboxId}-${selected}` : undefined}
          className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 pr-12 text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
        />

        {query ? (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear airport search"
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 active:scale-95"
          >
            <X size={18} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {open ? (
        <div
          id={listboxId}
          role="listbox"
          aria-label={`${label} airport results`}
          className="absolute left-0 right-0 z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-4 py-2 sm:hidden">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Airport results</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close airport results"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          {loading || searching ? (
            <div role="status" className="flex items-center justify-center gap-2 p-6 text-slate-600">
              <LoaderCircle className="animate-spin" size={20} aria-hidden="true" />
              {loading ? "Loading airports…" : "Searching airports…"}
            </div>
          ) : error ? (
            <div className="p-6 text-center text-slate-600">
              <p>{error}</p>
              <button
                type="button"
                onClick={retry}
                className="mx-auto mt-3 inline-flex items-center gap-2 rounded-lg border px-3 py-2 font-semibold text-sky-700 hover:bg-sky-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <RotateCw size={16} aria-hidden="true" />Retry
              </button>
            </div>
          ) : results.length ? (
            results.map((airport, index) => (
              <button
                key={`${airport.iata}-${airport.icao}`}
                id={`${listboxId}-${index}`}
                role="option"
                aria-selected={selected === index}
                type="button"
                onMouseEnter={() => setSelected(index)}
                onClick={() => choose(airport)}
                className={`flex w-full items-center gap-4 px-4 py-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500 ${
                  selected === index ? "bg-sky-100" : "hover:bg-slate-50"
                }`}
              >
                <Plane className="text-sky-500" size={18} aria-hidden="true" />
                <div className="flex-1 overflow-hidden">
                  <div className="truncate font-semibold text-slate-900">{airport.name}</div>
                  <div className="truncate text-sm text-slate-500">{airport.city}, {airport.country}</div>
                </div>
                <div className="rounded-lg bg-sky-100 px-2 py-1 text-xs font-bold text-sky-700">{airport.iata}</div>
              </button>
            ))
          ) : query.trim().length >= minimumLength ? (
            <div role="status" className="p-6 text-center text-slate-500">
              <MapPin className="mx-auto mb-2" size={22} aria-hidden="true" />
              No airports found.
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
