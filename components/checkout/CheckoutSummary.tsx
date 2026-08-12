"use client";

import { useEffect, useRef, useState } from "react";
import { Calendar, CreditCard, Plane, Users } from "lucide-react";

type CheckoutOffer = Record<string, unknown> & {
  id: string;
  total_amount?: string | number;
  total_currency?: string;
  expires_at?: string;
  owner?: { name?: string };
  passengers?: Array<{ id?: string }>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readJson(response: Response) {
  try {
    const value: unknown = await response.json();
    return isRecord(value) ? value : null;
  } catch {
    return null;
  }
}

export default function CheckoutSummary() {
  const [offer, setOffer] = useState<CheckoutOffer | null>(null);
  const [passengerCount, setPassengerCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState("");
  const [isStartingPayment, setIsStartingPayment] = useState(false);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const paymentInFlight = useRef(false);

  useEffect(() => {
    const saved = sessionStorage.getItem("selectedOffer");
    if (!saved) return;
    try {
      const parsed: unknown = JSON.parse(saved);
      if (isRecord(parsed) && typeof parsed.id === "string") {
        setOffer(parsed as CheckoutOffer);
      }
    } catch {
      sessionStorage.removeItem("selectedOffer");
    }
  }, []);

  useEffect(() => {
    function loadServices() {
      try {
        const stored: unknown = JSON.parse(sessionStorage.getItem("selectedAirlineServiceIds") || "[]");
        setSelectedServiceIds(Array.isArray(stored) ? stored.filter((id): id is string => typeof id === "string") : []);
      } catch { setSelectedServiceIds([]); }
    }
    loadServices(); window.addEventListener("airline-services-updated", loadServices); window.addEventListener("storage", loadServices);
    return () => { window.removeEventListener("airline-services-updated", loadServices); window.removeEventListener("storage", loadServices); };
  }, []);

  useEffect(() => {
    function loadPassengers() {
      try {
        const saved: unknown = JSON.parse(
          sessionStorage.getItem("bookingPassengers") || "[]",
        );
        setPassengerCount(Array.isArray(saved) ? saved.length : 0);
      } catch {
        setPassengerCount(0);
      }
    }
    loadPassengers();
    window.addEventListener("passenger-updated", loadPassengers);
    window.addEventListener("storage", loadPassengers);
    return () => {
      window.removeEventListener("passenger-updated", loadPassengers);
      window.removeEventListener("storage", loadPassengers);
    };
  }, []);

  useEffect(() => {
    if (!offer?.expires_at) return;
    function updateTimer() {
      const difference = new Date(offer!.expires_at!).getTime() - Date.now();
      if (difference <= 0) {
        setTimeLeft("Expired");
        return;
      }
      const minutes = Math.floor(difference / 60_000);
      const seconds = Math.floor((difference % 60_000) / 1_000);
      setTimeLeft(`${minutes}:${seconds.toString().padStart(2, "0")}`);
    }
    updateTimer();
    const timer = window.setInterval(updateTimer, 1_000);
    return () => window.clearInterval(timer);
  }, [offer]);

  const total = Number(offer?.total_amount || 0);
  const expectedPassengers = offer?.passengers?.length || 0;

  async function continueToPayment() {
    if (!offer || paymentInFlight.current) return;
    if (!expectedPassengers || passengerCount !== expectedPassengers) {
      alert(`Add details for all ${expectedPassengers || "selected"} traveller(s) before payment.`);
      return;
    }

    paymentInFlight.current = true;
    setIsStartingPayment(true);
    let navigationStarted = false;

    try {
      const auth = await fetch("/api/auth/me", { cache: "no-store" });
      const authData = await readJson(auth);
      if (!auth.ok || authData?.authenticated !== true) {
        sessionStorage.setItem("redirectAfterLogin", "/checkout");
        navigationStarted = true;
        window.location.assign("/portal/login");
        return;
      }

      const validationResponse = await fetch("/api/flights/revalidate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offerId: offer.id }),
      });
      const validation = await readJson(validationResponse);
      if (!validationResponse.ok || !validation) {
        alert(
          typeof validation?.message === "string"
            ? validation.message
            : "Unable to validate this fare.",
        );
        return;
      }
      if (validation.status === "expired") {
        alert("This fare is no longer available. Please search again.");
        return;
      }
      if (validation.status === "price_changed") {
        alert(
          `The fare changed from ${String(validation.oldPrice)} to ${String(validation.newPrice)} ${String(validation.currency || "")}. Please search again.`,
        );
        return;
      }

      const storedPassengers: unknown = JSON.parse(
        sessionStorage.getItem("bookingPassengers") || "[]",
      );
      const passengers = Array.isArray(storedPassengers) ? storedPassengers : [];
      let checkoutAttemptId = sessionStorage.getItem("checkoutAttemptId");
      if (!checkoutAttemptId) {
        checkoutAttemptId = crypto.randomUUID();
        sessionStorage.setItem("checkoutAttemptId", checkoutAttemptId);
      }

      const response = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checkoutAttemptId,
          offerId: offer.id,
          passengers,
          serviceIds: selectedServiceIds,
        }),
      });
      const data = await readJson(response);
      if (!response.ok) {
        if (response.status === 409) sessionStorage.removeItem("checkoutAttemptId");
        alert(typeof data?.message === "string" ? data.message : "Unable to start payment.");
        return;
      }
      if (typeof data?.url !== "string" || !data.url) {
        alert("Payment session did not include a checkout URL.");
        return;
      }

      navigationStarted = true;
      window.location.assign(data.url);
    } catch (error) {
      console.error("Payment start failed", error);
      alert("Payment could not be started.");
    } finally {
      if (!navigationStarted) {
        paymentInFlight.current = false;
        setIsStartingPayment(false);
      }
    }
  }

  if (!offer) {
    return (
      <aside className="rounded-2xl bg-white p-6 shadow-lg">
        <h2 className="mb-4 text-xl font-bold">Booking Summary</h2>
        <p className="text-sm text-slate-500">No booking selected.</p>
      </aside>
    );
  }

  return (
    <aside className="sticky top-24 rounded-2xl bg-white p-6 shadow-xl">
      <h2 className="mb-6 text-2xl font-bold">Booking Summary</h2>
      <div className="mb-5 rounded-xl border border-sky-200 bg-sky-50 p-4">
        <p className="text-sm text-slate-500">Fare validation</p>
        <p className="font-semibold text-sky-700">Validated again before payment</p>
        {offer.expires_at ? (
          <>
            <p className="mt-2 text-sm">Offer expires in</p>
            <p className="text-2xl font-bold">{timeLeft}</p>
          </>
        ) : null}
      </div>

      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <Plane className="text-blue-600" />
          <div>
            <p className="font-semibold">{offer.owner?.name || "Airline"}</p>
            <p className="break-all text-xs text-slate-500">{offer.id}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Calendar className="text-blue-600" />
          <div>
            <p className="font-semibold">Itinerary</p>
            <p className="text-sm text-slate-500">See the flight details on this page</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Users className="text-blue-600" />
          <div>
            <p className="font-semibold">Travellers</p>
            <p className="text-sm text-slate-500">
              {passengerCount} of {expectedPassengers} completed
            </p>
          </div>
        </div>
        <hr />
        <div className="flex justify-between text-2xl font-bold">
          <span>Total</span>
          <span>{offer.total_currency} {total.toFixed(2)}</span>
        </div>
        <p className="text-xs leading-5 text-slate-500">
          Taxes and JAY&apos;s booking markup are included. Optional airline services are charged only when returned and selected through Duffel.
        </p>
        {selectedServiceIds.length ? <p className="text-sm font-medium text-sky-700">{selectedServiceIds.length} airline service{selectedServiceIds.length === 1 ? "" : "s"} selected; final total is recalculated server-side before Stripe.</p> : null}
        <button
          onClick={continueToPayment}
          disabled={isStartingPayment || timeLeft === "Expired"}
          aria-busy={isStartingPayment}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-4 text-lg font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <CreditCard size={20} />
          {isStartingPayment ? "Starting Payment…" : "Continue to Payment"}
        </button>
      </div>
    </aside>
  );
}
