"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const disclaimerSlugs = new Set(["travel-insurance", "residency-immigration-guidance"]);

export function ManagedServiceRequestForm({ slug }: { slug: string }) {
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(""); const [reference, setReference] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries()) as Record<string, unknown>;
    payload.serviceSlug = slug; payload.consent = form.get("consent") === "on"; payload.disclaimerAccepted = form.get("disclaimerAccepted") === "on";
    try {
      const response = await fetch("/api/service-requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json().catch(() => ({})) as { message?: string; data?: { reference?: string } };
      if (response.status === 401) { sessionStorage.setItem("redirectAfterLogin", `/services/${slug}`); window.location.assign(`/portal/login?next=${encodeURIComponent(`/services/${slug}`)}`); return; }
      if (!response.ok) throw new Error(data.message || "Unable to submit request.");
      setReference(data.data?.reference || "Submitted"); setMessage("Your request was saved. The team will confirm scope, price and next steps before any payment.");
      event.currentTarget.reset();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to submit request."); }
    finally { setBusy(false); }
  }
  if (reference) return <div className="rounded-xl border border-green-200 bg-green-50 p-6"><h2 className="text-xl font-bold text-green-900">Request {reference}</h2><p className="mt-2 text-green-800">{message}</p><Button asChild className="mt-4"><Link href="/portal">Track in portal</Link></Button></div>;
  return <form onSubmit={submit} className="grid gap-5 rounded-xl border bg-white p-6 shadow-sm">
    <div><Label htmlFor="customerName">Your name</Label><Input id="customerName" name="customerName" required minLength={2} maxLength={160} /></div>
    <div><Label htmlFor="phone">Phone / WhatsApp</Label><Input id="phone" name="phone" maxLength={40} /></div>
    <div><Label htmlFor="destination">Destination or jurisdiction, if relevant</Label><Input id="destination" name="destination" maxLength={160} /></div>
    <div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="startDate">Relevant date</Label><Input id="startDate" name="startDate" type="date" /></div><div><Label htmlFor="deadline">Needed by</Label><Input id="deadline" name="deadline" type="date" /></div></div>
    <div><Label htmlFor="budget">Budget, if applicable</Label><Input id="budget" name="budget" maxLength={160} /></div>
    <div><Label htmlFor="details">Requirements</Label><Textarea id="details" name="details" required minLength={20} maxLength={5000} rows={8} placeholder="Describe travellers, languages, source documents, route, luggage, vehicle, role, deliverable, revision or other relevant details." /></div>
    {disclaimerSlugs.has(slug) ? <label className="flex items-start gap-3 text-sm"><input className="mt-1" type="checkbox" name="disclaimerAccepted" required /><span>{slug === "travel-insurance" ? "I understand Jay Documentation Hub coordinates or refers insurance requests to third-party insurers and is not itself the insurer." : "I understand this is general document and process support, not legal advice or representation; a regulated adviser may be required."}</span></label> : null}
    <label className="flex items-start gap-3 text-sm"><input className="mt-1" type="checkbox" name="consent" required /><span>I consent to storage of this intake and understand that requested files must be uploaded separately through the private document vault and are subject to retention/deletion rules.</span></label>
    <Button type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit managed request"}</Button>
    {message ? <p role="alert" aria-live="polite" className="text-sm text-red-600">{message}</p> : null}
  </form>;
}
