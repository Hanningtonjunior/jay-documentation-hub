import type { Airport } from "@/lib/airports";

export const AIRPORT_QUERY_MIN_LENGTH = 2;

export function normalizeAirportQuery(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[()\[\],./_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function airportSearchText(airport: Airport) {
  return normalizeAirportQuery(
    [
      airport.city,
      airport.name,
      airport.iata,
      airport.icao,
      airport.country,
      `${airport.city} (${airport.iata})`,
    ].join(" "),
  );
}

function airportScore(airport: Airport, normalizedQuery: string) {
  const iata = airport.iata.toLowerCase();
  const city = normalizeAirportQuery(airport.city);
  const name = normalizeAirportQuery(airport.name);
  const combined = normalizeAirportQuery(`${airport.city} ${airport.iata}`);

  if (iata === normalizedQuery) return 0;
  if (combined === normalizedQuery) return 1;
  if (city === normalizedQuery) return 2;
  if (name === normalizedQuery) return 3;
  if (iata.startsWith(normalizedQuery)) return 4;
  if (city.startsWith(normalizedQuery)) return 5;
  if (name.startsWith(normalizedQuery)) return 6;
  return 10;
}

export function searchAirports(
  airports: Airport[],
  query: string,
  limit = 10,
) {
  const normalizedQuery = normalizeAirportQuery(query);
  if (normalizedQuery.length < AIRPORT_QUERY_MIN_LENGTH) return [];

  const tokens = normalizedQuery.split(" ").filter(Boolean);

  return airports
    .filter((airport) => {
      const searchText = airportSearchText(airport);
      return tokens.every((token) => searchText.includes(token));
    })
    .sort((left, right) => {
      const scoreDifference =
        airportScore(left, normalizedQuery) - airportScore(right, normalizedQuery);
      if (scoreDifference) return scoreDifference;
      return left.city.localeCompare(right.city) || left.iata.localeCompare(right.iata);
    })
    .slice(0, limit);
}
