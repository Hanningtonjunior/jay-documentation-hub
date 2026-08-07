"use client";

import { useEffect, useMemo, useState } from "react";
import Fuse from "fuse.js";

export interface Airport {
  iata: string;
  icao: string;
  city: string;
  country: string;
  name: string;
  lat: number;
  lon: number;
}

export function useAirportSearch() {
  const [airports, setAirports] = useState<Airport[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetch("/data/airports.json")
      .then((r) => r.json())
      .then((data) => setAirports(data))
      .catch(console.error);
  }, []);

  const fuse = useMemo(() => {
    return new Fuse(airports, {
      keys: [
        "iata",
        "icao",
        "city",
        "country",
        "name",
      ],
      threshold: 0.28,
      ignoreLocation: true,
      minMatchCharLength: 2,
    });
  }, [airports]);

  const results = useMemo(() => {
    if (query.trim().length < 2) return [];

    return fuse
      .search(query)
      .slice(0, 10)
      .map((r) => r.item);
  }, [query, fuse]);

  return {
    query,
    setQuery,
    results,
  };
}