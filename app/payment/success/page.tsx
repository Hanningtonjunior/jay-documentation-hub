"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

function PaymentSuccessContent() {
  const params = useSearchParams();

  const sessionId = params.get("session_id");

  const [status, setStatus] = useState("Verifying payment...");

  useEffect(() => {
    if (!sessionId) return;

    async function verify() {
      const res = await fetch(
        `/api/payments/session?session_id=${sessionId}`
      );

      const session = await res.json();

      if (session.payment_status !== "paid") {
        setStatus("Payment not completed.");
        return;
      }

      setStatus("Payment verified. Creating airline booking...");

      const passengers = JSON.parse(
        sessionStorage.getItem("bookingPassengers") || "[]"
      );

      const offer = JSON.parse(
        sessionStorage.getItem("selectedOffer") || "{}"
      );
console.log("Selected Offer:", offer);
console.log("Offer Total:", offer.total_amount);
console.log("Offer Currency:", offer.total_currency);
      const order = await fetch("/api/flights/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
  offer,
  offerId: offer.id,
  amount: offer.total_amount,
  currency: offer.total_currency,
  passengers,
}),
      });

      if (!order.ok) {
        setStatus("Payment received. Airline booking failed.");
        return;
      }

      setStatus("🎉 Booking confirmed.");
    }

    verify();
  }, [sessionId]);

  return (
    <main className="mx-auto max-w-3xl py-20 text-center">
      <h1 className="text-4xl font-bold text-green-600">
        Payment Successful 🎉
      </h1>

      <p className="mt-6 text-lg">{status}</p>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={(
        <main className="mx-auto max-w-3xl py-20 text-center">
          <h1 className="text-4xl font-bold text-green-600">
            Payment Successful 🎉
          </h1>
          <p className="mt-6 text-lg">Verifying payment...</p>
        </main>
      )}
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
