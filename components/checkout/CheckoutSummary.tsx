"use client";

import { useEffect, useRef, useState } from "react";
import { Plane, Calendar, Users, CreditCard } from "lucide-react";

const EXTRA_PRICES: Record<string, number> = {
  bag: 35,
  seat: 18,
  insurance: 22,
  transfer: 30,
  lounge: 45,
  flex: 50,
};

const EXTRA_NAMES: Record<string, string> = {
  bag: "Extra Checked Bag",
  seat: "Premium Seat",
  insurance: "Travel Insurance",
  transfer: "Airport Transfer",
  lounge: "Lounge Access",
  flex: "Flexible Ticket",
};

type CheckoutOffer = Record<string, unknown> & {
  id: string;
  total_amount?: string | number;
  total_currency?: string;
  expires_at?: string;
  owner?: { name?: string };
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
  const [extras, setExtras] = useState<string[]>([]);
  const [extrasTotal, setExtrasTotal] = useState(0);
  const [timeLeft, setTimeLeft] = useState("");
  const [isStartingPayment, setIsStartingPayment] = useState(false);
  const paymentInFlight = useRef(false);

  useEffect(() => {
    const saved = sessionStorage.getItem("selectedOffer");

    if (saved) {
      try {
        const parsed: unknown = JSON.parse(saved);
        if (isRecord(parsed) && typeof parsed.id === "string") {
          setOffer(parsed as CheckoutOffer);
        }
      } catch {
        sessionStorage.removeItem("selectedOffer");
      }
    }
  }, []);

  useEffect(() => {
    function loadExtras() {
      const saved = sessionStorage.getItem("bookingExtras");

      if (!saved) {
        setExtras([]);
        setExtrasTotal(0);
        return;
      }

  const parsed: unknown = JSON.parse(saved);
  const selected = Array.isArray(parsed)
    ? parsed.filter((value): value is string => typeof value === "string")
    : [];

  setExtras(selected);

  const total = selected.reduce(
    (sum: number, id: string) =>
      sum + (EXTRA_PRICES[id] || 0),
    0
  );

  setExtrasTotal(total);
}

    loadExtras();

    window.addEventListener("storage", loadExtras);
window.addEventListener("extras-updated", loadExtras);

    return () => {
  window.removeEventListener("storage", loadExtras);
  window.removeEventListener("extras-updated", loadExtras);
};

}, []);

useEffect(() => {
  if (!offer?.expires_at) return;
  const expiresAt = offer.expires_at;

  const timer = setInterval(() => {
    const expires = new Date(expiresAt).getTime();
    const now = Date.now();

    const diff = expires - now;

    if (diff <= 0) {
      setTimeLeft("Expired");
      clearInterval(timer);
      return;
    }

    const mins = Math.floor(diff / 60000);
    const secs = Math.floor((diff % 60000) / 1000);

    setTimeLeft(
      `${mins}:${secs.toString().padStart(2, "0")}`
    );
  }, 1000);

  return () => clearInterval(timer);
}, [offer]);

  const flightTotal = Number(offer?.total_amount || 0);
  const grandTotal = flightTotal + extrasTotal;

  async function continueToPayment() {
    if (!offer || paymentInFlight.current) return;

    paymentInFlight.current = true;
    setIsStartingPayment(true);
    let navigationStarted = false;

    try {
      const auth = await fetch("/api/auth/me");
      const authData = await readJson(auth);

      if (!auth.ok || authData?.authenticated !== true) {
        sessionStorage.setItem("redirectAfterLogin", "/checkout");
        navigationStarted = true;
        window.location.assign("/portal/login");
        return;
      }

      const validate = await fetch("/api/flights/revalidate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offer }),
      });
      const validation = await readJson(validate);

      if (!validate.ok || !validation) {
        alert(
          typeof validation?.message === "string"
            ? validation.message
            : "Unable to validate this fare.",
        );
        return;
      }

      if (validation.status === "expired") {
        alert("❌ This fare is no longer available.");
        return;
      }

      if (validation.status === "price_changed") {
        alert(
          `⚠ Fare changed from ${String(validation.oldPrice)} to ${String(validation.newPrice)}`,
        );
        return;
      }

      const storedPassengers: unknown = JSON.parse(
        sessionStorage.getItem("bookingPassengers") || "[]",
      );
      const passengers = Array.isArray(storedPassengers) ? storedPassengers : [];

      const response = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerId: offer.id,
          description: `${offer.owner?.name || "Flight"} Booking`,
          amount: grandTotal,
          currency: (offer.total_currency || "USD").toLowerCase(),
          passengers,
        }),
      });
      const data = await readJson(response);

      if (!response.ok) {
        alert(
          typeof data?.message === "string"
            ? data.message
            : "Unable to start payment.",
        );
        return;
      }

      if (typeof data?.url !== "string" || !data.url) {
        alert("Payment session did not include a checkout URL.");
        return;
      }

      navigationStarted = true;
      window.location.assign(data.url);
    } catch (error) {
      console.error(error);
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
        <h2 className="mb-4 text-xl font-bold">
          Booking Summary
        </h2>

        <p className="text-sm text-slate-500">
          No booking selected.
        </p>
      </aside>
    );
  }

  return (
    <aside className="sticky top-24 rounded-2xl bg-white p-6 shadow-xl">

      <h2 className="mb-6 text-2xl font-bold">
  Booking Summary
</h2>

<div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4">
  <p className="text-sm text-slate-500">
    Fare Status
  </p>

  <p className="font-semibold text-green-700">
    🟢 Fare Confirmed
  </p>

  <p className="mt-2 text-sm">
    Offer expires in
  </p>

  <p className="text-2xl font-bold">
    {timeLeft}
  </p>
</div>

<div className="space-y-5">

        <div className="flex items-center gap-3">
          <Plane className="text-blue-600" />

          <div>
            <p className="font-semibold">
              {offer.owner?.name || "Airline"}
            </p>

            <p className="text-xs break-all text-slate-500">
              {offer.id}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Calendar className="text-blue-600" />

          <div>
            <p className="font-semibold">
              Departure
            </p>

            <p className="text-sm text-slate-500">
              See itinerary after booking
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Users className="text-blue-600" />

          <div>
            <p className="font-semibold">
              Travellers
            </p>

            <p className="text-sm text-slate-500">
              1 Adult
            </p>
          </div>
        </div>

        <hr />

        <h3 className="text-lg font-semibold">
          Price Breakdown
        </h3>

        <div className="flex justify-between">
          <span>Flight Fare</span>

          <span>
            {offer.total_currency}{" "}
            {flightTotal.toFixed(2)}
          </span>
        </div>

        <div className="flex justify-between">
          <span>Taxes & Airport Fees</span>

          <span>Included</span>
        </div>

        <div className="flex justify-between">
          <span>Booking Service</span>

          <span>Included</span>
        </div>

        {extras.length > 0 && (
          <>
            <hr />

            <h3 className="font-semibold">
              Selected Extras
            </h3>
            <div className="flex justify-between font-semibold">
  <span>Extras Total</span>

  <span>
    +{offer.total_currency}{" "}
    {extrasTotal.toFixed(2)}
  </span>
</div>

            {extras.map((id) => (
              <div
                key={id}
                className="flex justify-between"
              >
                <span>{EXTRA_NAMES[id]}</span>

                <span>
                  +{offer.total_currency}{" "}
                  {EXTRA_PRICES[id].toFixed(2)}
                </span>
              </div>
            ))}
          </>
        )}

        <hr />

        <div className="flex justify-between text-2xl font-bold">
          <span>Total</span>

          <span>
            {offer.total_currency}{" "}
            {grandTotal.toFixed(2)}
          </span>
        </div>

        <button
          onClick={continueToPayment}
          disabled={isStartingPayment}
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
