"use client";

import { useEffect, useState } from "react";

type AirlineService = {
  id: string;
  type?: string;
  total_amount?: string;
  total_currency?: string;
};

function isService(value: unknown): value is AirlineService {
  return typeof value === "object" && value !== null && typeof (value as { id?: unknown }).id === "string";
}

export default function ExtrasSelector() {
  const [loading, setLoading] = useState(true);
  const [seatMapCount, setSeatMapCount] = useState(0);
  const [services, setServices] = useState<AirlineService[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const saved = sessionStorage.getItem("selectedOffer");
        const offer: unknown = saved ? JSON.parse(saved) : null;
        if (!offer || typeof offer !== "object" || typeof (offer as { id?: unknown }).id !== "string") {
          setMessage("No flight has been selected.");
          return;
        }
        const body = JSON.stringify({ offerId: (offer as { id: string }).id });
        const [serviceResponse, seatResponse] = await Promise.all([
          fetch("/api/flights/services", { method: "POST", headers: { "Content-Type": "application/json" }, body }),
          fetch("/api/flights/seat-maps", { method: "POST", headers: { "Content-Type": "application/json" }, body }),
        ]);
        const serviceData = (await serviceResponse.json().catch(() => ({}))) as { services?: unknown[]; message?: string };
        const seatData = (await seatResponse.json().catch(() => ({}))) as { seatMaps?: unknown[] };
        setServices(Array.isArray(serviceData.services) ? serviceData.services.filter(isService) : []);
        setSeatMapCount(Array.isArray(seatData.seatMaps) ? seatData.seatMaps.length : 0);
        if (!serviceResponse.ok && serviceData.message) setMessage(serviceData.message);
      } catch {
        setMessage("Airline extras are currently unavailable. This does not block booking.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  return (
    <div className="rounded-2xl bg-white p-6 shadow-lg">
      <h2 className="mb-6 text-2xl font-bold">Airline Extras</h2>
      {loading ? <p className="text-slate-500">Checking the selected offer for airline services…</p> : null}
      {!loading && message ? <p className="rounded-lg border bg-slate-50 p-4 text-sm text-slate-600">{message}</p> : null}

      {!loading && services.length ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">These are the only optional services currently returned by Duffel for this offer.</p>
          {services.map((service) => (
            <div key={service.id} className="flex items-center justify-between rounded-xl border p-4">
              <div>
                <p className="font-semibold capitalize">{(service.type || "airline service").replaceAll("_", " ")}</p>
                <p className="text-xs text-slate-500">{service.id}</p>
              </div>
              <p className="font-semibold">
                {service.total_amount ? `${service.total_currency || ""} ${service.total_amount}` : "Price from airline"}
              </p>
            </div>
          ))}
          <p className="text-xs text-slate-500">Optional services are shown for transparency and are not added unless a supported selection step confirms them.</p>
        </div>
      ) : null}

      {!loading && !services.length && !message ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <h3 className="font-semibold">No optional services returned</h3>
          <p className="mt-2 text-sm text-slate-600">Duffel did not return bookable baggage, meals, Wi-Fi, or priority services for this offer.</p>
        </div>
      ) : null}

      {!loading ? (
        <p className="mt-4 text-sm text-slate-600">
          {seatMapCount > 0
            ? `${seatMapCount} seat map(s) are available, but no seat is treated as selected until airline confirmation.`
            : "Seat selection is unavailable for this itinerary and does not block booking."}
        </p>
      ) : null}
    </div>
  );
}
