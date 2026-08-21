"use client";

import { useEffect, useState } from "react";

type AirlineService = {
  id: string;
  type?: string;
  total_amount?: string;
  total_currency?: string;
  passenger_id?: string;
  metadata?: { type?: string; designator?: string };
};

function isService(value: unknown): value is AirlineService {
  return typeof value === "object" && value !== null && typeof (value as { id?: unknown }).id === "string";
}

export default function ExtrasSelector() {
  const [loading, setLoading] = useState(true);
  const [seatMapCount, setSeatMapCount] = useState(0);
  const [services, setServices] = useState<AirlineService[]>([]);
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<string[]>([]);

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
        const availableServices = Array.isArray(serviceData.services) ? serviceData.services.filter(isService) : [];
        setServices(availableServices);
        setSeatMapCount(Array.isArray(seatData.seatMaps) ? seatData.seatMaps.length : 0);
        if (!serviceResponse.ok && serviceData.message) setMessage(serviceData.message);
        try {
          const stored: unknown = JSON.parse(sessionStorage.getItem("selectedAirlineServiceIds") || "[]");
          if (Array.isArray(stored)) {
            const availableIds = new Set(availableServices.map((service) => service.id));
            const validStoredIds = stored.filter((id): id is string => typeof id === "string" && availableIds.has(id));
            setSelected(validStoredIds);
            sessionStorage.setItem("selectedAirlineServiceIds", JSON.stringify(validStoredIds));
          }
        } catch { sessionStorage.removeItem("selectedAirlineServiceIds"); }
      } catch {
        setMessage("Airline extras are currently unavailable. This does not block booking.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  function toggle(id: string) {
    setSelected((current) => {
      const next = current.includes(id) ? current.filter((value) => value !== id) : [...current, id];
      sessionStorage.setItem("selectedAirlineServiceIds", JSON.stringify(next));
      window.dispatchEvent(new Event("airline-services-updated"));
      return next;
    });
  }

  return (
    <div className="rounded-2xl bg-white p-6 shadow-lg">
      <h2 className="mb-6 text-2xl font-bold">Airline Extras</h2>
      {loading ? <p className="text-slate-500">Checking the selected offer for airline services…</p> : null}
      {!loading && message ? <p className="rounded-lg border bg-slate-50 p-4 text-sm text-slate-600">{message}</p> : null}

      {!loading && services.length ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">These are the only optional services currently returned by Duffel for this offer.</p>
          {services.map((service) => (
            <label key={service.id} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border p-4">
              <input type="checkbox" checked={selected.includes(service.id)} onChange={() => toggle(service.id)} aria-label={`Select ${(service.type || "airline service").replaceAll("_", " ")}`} />
              <div>
                <p className="font-semibold capitalize">{service.metadata?.designator ? `Seat ${service.metadata.designator}` : (service.type || service.metadata?.type || "airline service").replaceAll("_", " ")}</p>
                {service.passenger_id ? <p className="text-xs text-slate-500">Assigned to the traveller shown in the final review</p> : null}
              </div>
              <p className="font-semibold">
                {service.total_amount ? `${service.total_currency || ""} ${service.total_amount}` : "Price from airline"}
              </p>
            </label>
          ))}
          <p className="text-xs text-slate-500">Only selected services are revalidated, charged and sent to Duffel with the order. Availability can change before payment.</p>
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
            : "Seat selection: Not supported by this airline for this itinerary. This does not block booking."}
        </p>
      ) : null}
    </div>
  );
}
