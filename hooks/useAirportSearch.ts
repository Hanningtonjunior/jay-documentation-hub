"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AIRPORT_QUERY_MIN_LENGTH,
  searchAirports,
} from "@/lib/airport-search";
import type { Airport } from "@/lib/airports";

export type { Airport } from "@/lib/airports";

export function useAirportSearch() {
  const [airports, setAirports] = useState<Airport[]>([]);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    fetch("/data/airports.json", {
      cache: "force-cache",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Airport directory unavailable");
        const data: unknown = await response.json();
        if (!Array.isArray(data)) throw new Error("Airport directory is invalid");
        setAirports(data as Airport[]);
      })
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError("Airport search is temporarily unavailable.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [loadAttempt]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 180);
    return () => window.clearTimeout(timer);
  }, [query]);

  const results = useMemo(() => {
    if (loading || error) return [];
    return searchAirports(airports, debouncedQuery);
  }, [airports, debouncedQuery, error, loading]);

  const retry = useCallback(() => setLoadAttempt((attempt) => attempt + 1), []);

  return {
    query,
    setQuery,
    results,
    loading,
    searching: query !== debouncedQuery,
    error,
    retry,
    minimumLength: AIRPORT_QUERY_MIN_LENGTH,
  };
}
