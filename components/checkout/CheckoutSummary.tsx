"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Calendar, CreditCard, Plane, ShieldCheck, Users } from "lucide-react";

type CheckoutOffer = Record<string, unknown> & {
  id: string;
  total_amount?: string | number;
  total_currency?: string;
  expires_at?: string;
  owner?: { name?: string };
  passengers?: Array<{ id?: string }>;
};

type PriceReview = {
  calculationKey: string;
  status: string;
  price: {
    currency: string;
    selectedExtras: Array<{
      id: string;
      type: string;
      designator?: string | null;
      passengerIds?: string[];
      totalAmount: string;
    }>;
    extrasTotal: string;
    finalTotal: string;
    finalTotalMinor: number;
    disclosure: string;
    policyVersion: string;
    fareConditions: {
      refundableBeforeDeparture: { allowed: boolean; penaltyAmount: string | null; currency: string | null };
      changeableBeforeDeparture: { allowed: boolean; penaltyAmount: string | null; currency: string | null };
      supplierRulesControl: boolean;
    };
  };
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

function readStoredPassengers() {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem("bookingPassengers") || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export default function CheckoutSummary() {
  const [offer, setOffer] = useState<CheckoutOffer | null>(null);
  const [passengerCount, setPassengerCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState("");
  const [isStartingPayment, setIsStartingPayment] = useState(false);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [priceReview, setPriceReview] = useState<PriceReview | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [message, setMessage] = useState("");
  const paymentInFlight = useRef(false);

  useEffect(() => {
    const saved = sessionStorage.getItem("selectedOffer");
    if (!saved) return;
    try {
      const parsed: unknown = JSON.parse(saved);
      if (isRecord(parsed) && typeof parsed.id === "string") setOffer(parsed as CheckoutOffer);
    } catch {
      sessionStorage.removeItem("selectedOffer");
    }
  }, []);

  const invalidateReview = useCallback(() => {
    setPriceReview(null);
    setAccepted(false);
  }, []);

  useEffect(() => {
    function loadServices() {
      try {
        const stored: unknown = JSON.parse(sessionStorage.getItem("selectedAirlineServiceIds") || "[]");
        setSelectedServiceIds(Array.isArray(stored) ? stored.filter((id): id is string => typeof id === "string") : []);
      } catch {
        setSelectedServiceIds([]);
      }
      invalidateReview();
    }
    loadServices();
    window.addEventListener("airline-services-updated", loadServices);
    window.addEventListener("storage", loadServices);
    return () => {
      window.removeEventListener("airline-services-updated", loadServices);
      window.removeEventListener("storage", loadServices);
    };
  }, [invalidateReview]);

  useEffect(() => {
    function loadPassengers() {
      setPassengerCount(readStoredPassengers().length);
      invalidateReview();
    }
    loadPassengers();
    window.addEventListener("passenger-updated", loadPassengers);
    window.addEventListener("storage", loadPassengers);
    return () => {
      window.removeEventListener("passenger-updated", loadPassengers);
      window.removeEventListener("storage", loadPassengers);
    };
  }, [invalidateReview]);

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

  const expectedPassengers = offer?.passengers?.length || 0;

  async function ensureAuthenticated() {
    const auth = await fetch("/api/auth/me", { cache: "no-store" });
    const authData = await readJson(auth);
    if (!auth.ok || authData?.authenticated !== true) {
      sessionStorage.setItem("redirectAfterLogin", "/checkout");
      window.location.assign("/portal/login");
      return false;
    }
    return true;
  }

  async function revalidateFare(expectedTotalMinor?: number) {
    if (!offer) return null;
    const response = await fetch("/api/flights/revalidate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        offerId: offer.id,
        serviceIds: selectedServiceIds,
        passengers: readStoredPassengers(),
        expectedTotalMinor,
      }),
    });
    const data = await readJson(response);
    if (!response.ok || !data) {
      setMessage(typeof data?.message === "string" ? data.message : "Unable to validate this fare.");
      return null;
    }
    const review = data as unknown as PriceReview;
    if (!review.calculationKey || !review.price?.finalTotal) {
      setMessage("The final price could not be confirmed.");
      return null;
    }
    return review;
  }

  async function continueToPayment() {
    if (!offer || paymentInFlight.current) return;
    setMessage("");
    if (!expectedPassengers || passengerCount !== expectedPassengers) {
      setMessage(`Add details for all ${expectedPassengers || "selected"} traveller(s) before payment.`);
      return;
    }

    paymentInFlight.current = true;
    setIsStartingPayment(true);
    let navigationStarted = false;
    try {
      if (!await ensureAuthenticated()) {
        navigationStarted = true;
        return;
      }

      const latest = await revalidateFare(priceReview?.price.finalTotalMinor);
      if (!latest) return;

      if (!priceReview || latest.calculationKey !== priceReview.calculationKey) {
        setPriceReview(latest);
        setAccepted(false);
        setMessage(priceReview
          ? "The final price or fare terms changed. Review and accept the updated total before payment."
          : "Review the authoritative final total and fare conditions, then accept the policy to continue.");
        return;
      }
      if (!accepted) {
        setMessage("Accept the fare conditions and policy before payment.");
        return;
      }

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
          passengers: readStoredPassengers(),
          serviceIds: selectedServiceIds,
          calculationKey: latest.calculationKey,
          acceptedPolicyVersion: latest.price.policyVersion,
        }),
      });
      const data = await readJson(response);
      if (!response.ok) {
        if (response.status === 409) {
          sessionStorage.removeItem("checkoutAttemptId");
          setPriceReview(null);
          setAccepted(false);
        }
        setMessage(typeof data?.message === "string" ? data.message : "Unable to start payment.");
        return;
      }
      if (typeof data?.url !== "string" || !data.url) {
        setMessage("Payment session did not include a checkout URL.");
        return;
      }
      navigationStarted = true;
      window.location.assign(data.url);
    } catch {
      setMessage("Payment could not be started. Please retry.");
    } finally {
      if (!navigationStarted) {
        paymentInFlight.current = false;
        setIsStartingPayment(false);
      }
    }
  }

  if (!offer) {
    return <aside className="rounded-2xl bg-white p-6 shadow-lg"><h2 className="mb-4 text-xl font-bold">Booking Summary</h2><p className="text-sm text-slate-500">No booking selected.</p></aside>;
  }

  return (
    <aside className="sticky top-24 rounded-2xl bg-white p-6 shadow-xl">
      <h2 className="mb-6 text-2xl font-bold">Booking Summary</h2>
      <div className="mb-5 rounded-xl border border-sky-200 bg-sky-50 p-4">
        <p className="text-sm text-slate-500">Fare validation</p>
        <p className="font-semibold text-sky-700">Revalidated with Duffel before Stripe</p>
        {offer.expires_at ? <><p className="mt-2 text-sm">Offer expires in</p><p className="text-2xl font-bold">{timeLeft}</p></> : null}
      </div>

      <div className="space-y-5">
        <div className="flex items-center gap-3"><Plane className="text-blue-600" /><div><p className="font-semibold">{offer.owner?.name || "Airline"}</p><p className="text-sm text-slate-500">Selected live offer</p></div></div>
        <div className="flex items-center gap-3"><Calendar className="text-blue-600" /><div><p className="font-semibold">Itinerary</p><p className="text-sm text-slate-500">See the flight details on this page</p></div></div>
        <div className="flex items-center gap-3"><Users className="text-blue-600" /><div><p className="font-semibold">Travellers</p><p className="text-sm text-slate-500">{passengerCount} of {expectedPassengers} completed</p></div></div>

        {priceReview ? (
          <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-center gap-2 text-emerald-800"><ShieldCheck className="h-5 w-5" /><h3 className="font-bold">Final price confirmed</h3></div>
            {priceReview.price.selectedExtras.length ? <div className="mt-3 space-y-2">{priceReview.price.selectedExtras.map((extra) => <div key={extra.id} className="flex justify-between gap-3 text-sm"><span className="capitalize">{extra.designator ? `Seat ${extra.designator}` : extra.type.replaceAll("_", " ")}</span><span>{priceReview.price.currency} {extra.totalAmount}</span></div>)}</div> : <p className="mt-2 text-sm text-slate-600">No paid airline extras selected.</p>}
            <div className="mt-4 flex items-end justify-between border-t border-emerald-200 pt-4"><span className="font-bold">Final total payable</span><span className="text-2xl font-bold text-emerald-800">{priceReview.price.currency} {priceReview.price.finalTotal}</span></div>
            <p className="mt-3 text-xs leading-5 text-slate-600">{priceReview.price.disclosure}</p>
            <div className="mt-3 rounded-lg bg-white/70 p-3 text-sm text-slate-700">
              <p><strong>Refund before departure:</strong> {priceReview.price.fareConditions.refundableBeforeDeparture.allowed ? "Permitted by supplier rules; penalties may apply." : "Supplier fare is non-refundable."}</p>
              <p className="mt-1"><strong>Change before departure:</strong> {priceReview.price.fareConditions.changeableBeforeDeparture.allowed ? "Permitted by supplier rules; fees and fare difference may apply." : "Not permitted by the supplier fare."}</p>
            </div>
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-lg border border-emerald-200 bg-white p-3 text-sm">
              <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} className="mt-1 h-4 w-4" />
              <span>I accept these fare conditions and the versioned <Link href="/policies/cancellation-changes-refunds" target="_blank" className="font-semibold text-sky-700 underline">Cancellation, Changes and Refund Policy</Link>. I understand the final amount includes Jay service fees.</span>
            </label>
          </div>
        ) : (
          <div className="flex justify-between text-2xl font-bold"><span>Current displayed total</span><span>{offer.total_currency} {Number(offer.total_amount || 0).toFixed(2)}</span></div>
        )}

        {selectedServiceIds.length ? <p className="text-sm font-medium text-sky-700">{selectedServiceIds.length} airline service{selectedServiceIds.length === 1 ? "" : "s"} selected. Prices are confirmed in the final review.</p> : null}
        {message ? <p role="status" aria-live="polite" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{message}</p> : null}
        <button
          type="button"
          onClick={continueToPayment}
          disabled={isStartingPayment || timeLeft === "Expired" || Boolean(priceReview && !accepted)}
          aria-busy={isStartingPayment}
          className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-lg font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <CreditCard size={20} aria-hidden="true" />
          {isStartingPayment ? "Confirming…" : priceReview ? "Continue to secure payment" : "Review final price"}
        </button>
      </div>
    </aside>
  );
}
