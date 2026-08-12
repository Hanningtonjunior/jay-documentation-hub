"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

async function post(url: string, body?: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({})) as { url?: string; message?: string };
  if (!response.ok || !data.url) throw new Error(data.message || "Billing action failed.");
  window.location.assign(data.url);
}

export function StartSubscriptionButton({ planCode, interval }: { planCode: string; interval: "month" | "year" }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return <div>
    <Button type="button" disabled={busy} onClick={async () => {
      setBusy(true); setMessage("");
      try { await post("/api/billing/checkout", { planCode, interval }); }
      catch (error) { setMessage(error instanceof Error ? error.message : "Billing action failed."); setBusy(false); }
    }}>{busy ? "Opening checkout…" : `Choose ${interval === "month" ? "monthly" : "annual"}`}</Button>
    {message ? <p role="alert" className="mt-2 text-sm text-red-600">{message}</p> : null}
  </div>;
}

export function BillingPortalButton() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return <div>
    <Button type="button" disabled={busy} onClick={async () => {
      setBusy(true); setMessage("");
      try { await post("/api/billing/portal"); }
      catch (error) { setMessage(error instanceof Error ? error.message : "Billing action failed."); setBusy(false); }
    }}>{busy ? "Opening…" : "Manage payment, plan or cancellation"}</Button>
    {message ? <p role="alert" className="mt-2 text-sm text-red-600">{message}</p> : null}
  </div>;
}
