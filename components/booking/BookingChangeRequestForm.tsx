"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function BookingChangeRequestForm({ bookingId }: { bookingId: string }) {
  const [type, setType] = useState<"cancellation" | "refund">("cancellation"); const [reason, setReason] = useState(""); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  return <form className="space-y-4" onSubmit={async (event) => {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/bookings/${bookingId}/change-requests`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestType: type, reason }) });
      const data = await response.json().catch(() => ({})) as { message?: string };
      if (!response.ok) throw new Error(data.message || "Unable to submit request.");
      setReason(""); setMessage("Request received for admin and provider review. Submission does not itself cancel the airline order or guarantee a refund.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to submit request."); }
    finally { setBusy(false); }
  }}>
    <div><Label htmlFor="changeType">Request</Label><select id="changeType" className="mt-1 h-10 w-full rounded-md border px-3" value={type} onChange={(event) => setType(event.target.value as typeof type)}><option value="cancellation">Cancellation review</option><option value="refund">Refund review</option></select></div>
    <div><Label htmlFor="changeReason">Reason and relevant details</Label><Textarea id="changeReason" value={reason} onChange={(event) => setReason(event.target.value)} required minLength={10} maxLength={2000} rows={4} /></div>
    <Button type="submit" variant="outline" disabled={busy}>{busy ? "Submitting…" : "Submit for review"}</Button>
    {message ? <p role="status" aria-live="polite" className="text-sm text-slate-600">{message}</p> : null}
  </form>;
}
