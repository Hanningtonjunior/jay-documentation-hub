"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

type Props = {
  bookingId: string;
  canRetry: boolean;
  canResend: boolean;
};

export function AdminBookingActions({ bookingId, canRetry, canResend }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState<"retry_order" | "resend_confirmation" | null>(null);
  const [message, setMessage] = useState("");

  async function perform(action: "retry_order" | "resend_confirmation") {
    setPending(action);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/flight-bookings/${bookingId}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, actionId: crypto.randomUUID() }),
      });
      const data = (await response.json()) as { message?: string };
      setMessage(response.ok ? data.message || "Action completed." : data.message || "Action failed.");
      if (response.ok) router.refresh();
    } catch {
      setMessage("Action failed.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {canRetry ? (
        <Button type="button" disabled={pending !== null} onClick={() => perform("retry_order")}>
          {pending === "retry_order" ? "Retrying…" : "Retry safe booking failure"}
        </Button>
      ) : null}
      {canResend ? (
        <Button type="button" variant="outline" disabled={pending !== null} onClick={() => perform("resend_confirmation")}>
          {pending === "resend_confirmation" ? "Sending…" : "Resend confirmation"}
        </Button>
      ) : null}
      {message ? <p className="w-full text-sm font-medium text-slate-700">{message}</p> : null}
    </div>
  );
}
