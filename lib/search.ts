import Fuse from "fuse.js";
import airports from "@/public/data/airports.json";

export const airportSearch = new Fuse(airports, {
  includeScore: true,
  threshold: 0.28,
  keys: [
    "iata",
    "icao",
    "name",
    "city",
    "country",
  ],
});