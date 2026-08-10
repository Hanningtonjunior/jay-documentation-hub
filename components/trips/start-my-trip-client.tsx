"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { INSURANCE_DISCLAIMER, VISA_DISCLAIMER } from "@/lib/trip-assistance";

const steps = ["Traveller", "Destination", "Visa", "Documents", "Insurance", "Flight & Hotel", "Review"];
type Traveller = Record<string, string> & { id?: string };
type RuleResult = { status: string; rule: Record<string, string> | null; documents: { document_type: string; required: boolean; instructions?: string }[]; verified: boolean; message: string };

async function request(url: string, body?: unknown) {
  const response = await fetch(url, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.message || "Something went wrong.");
  return json;
}

export function StartMyTripClient() {
  const [step, setStep] = useState(0); const [busy, setBusy] = useState(false); const [notice, setNotice] = useState<string | null>(null);
  const [travellers, setTravellers] = useState<Traveller[]>([]); const [travellerId, setTravellerId] = useState("");
  const [form, setForm] = useState<Traveller>({ legalFirstName: "", lastName: "", nationality: "", residenceCountry: "", dateOfBirth: "", passportNumber: "", passportExpiryDate: "" });
  const [trip, setTrip] = useState({ originCountry: "", destinationCountry: "", departureDate: "", returnDate: "", purpose: "TOURISM" });
  const [tripId, setTripId] = useState(""); const [result, setResult] = useState<RuleResult | null>(null); const [insurance, setInsurance] = useState(false);
  const [createdApplicationId, setCreatedApplicationId] = useState("");

  useEffect(() => { void (async () => { try { const json = await request("/api/travellers"); setTravellers(json.data || []); if (json.data?.[0]) setTravellerId(json.data[0].id); } catch { setNotice("Sign in to save and continue your trip."); } })(); }, []);
  const selected = useMemo(() => travellers.find((item) => item.id === travellerId), [travellers, travellerId]);
  const update = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));

  async function saveTraveller() {
    const json = await request("/api/travellers", { ...form, id: travellerId || undefined });
    const next = json.data as Traveller; setTravellers((current) => current.some((item) => item.id === next.id) ? current.map((item) => item.id === next.id ? next : item) : [...current, next]); setTravellerId(next.id || ""); return next;
  }
  async function saveTrip() { const json = await request("/api/trips", { ...trip, id: tripId || undefined, primaryTravellerId: travellerId }); setTripId(json.data.id); return json.data; }
  async function continueStep() {
    setBusy(true); setNotice(null);
    try {
      if (step === 0) await saveTraveller();
      if (step === 1) { await saveTrip(); const traveller = selected || form; const json = await request("/api/visa/check", { passportCountry: traveller.nationality, residenceCountry: traveller.residence_country || traveller.residenceCountry, destinationCountry: trip.destinationCountry, travelPurpose: trip.purpose }); setResult(json); }
      if (step === 4 && insurance) await request("/api/insurance/requests", { tripId, travellerId, destinationCountry: trip.destinationCountry, residenceCountry: selected?.residence_country || form.residenceCountry, departureDate: trip.departureDate, returnDate: trip.returnDate });
      if (step === 6) { if (createdApplicationId) return; const json = await request("/api/visa/applications", { tripId, travellerId, ruleId: result?.rule?.id, visaType: result?.rule?.visa_type, destinationCountry: trip.destinationCountry, purpose: trip.purpose, departureDate: trip.departureDate, returnDate: trip.returnDate, documents: result?.documents || [] }); setCreatedApplicationId(json.data.id); setNotice(`Application ${json.data.reference} ${json.duplicate ? "already exists" : "created"}. You can track it in your portal.`); return; }
      setStep((value) => Math.min(value + 1, steps.length - 1));
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to save your progress."); } finally { setBusy(false); }
  }
  async function saveLater() { try { setBusy(true); if (step === 0) await saveTraveller(); else await saveTrip(); setNotice("Your progress has been saved securely."); } catch { setNotice("Please sign in before saving."); } finally { setBusy(false); } }

  return <div className="mx-auto max-w-4xl">
    <div className="mb-8"><div className="mb-3 flex flex-wrap gap-2">{steps.map((label, index) => <Badge key={label} variant={index === step ? "default" : "secondary"}>{index + 1}. {label}</Badge>)}</div><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div></div>
    <Card><CardHeader><CardTitle>{steps[step]}</CardTitle></CardHeader><CardContent className="space-y-5">
      {step === 0 && <div className="grid gap-4 md:grid-cols-2">
        {travellers.length > 0 && <div className="md:col-span-2"><Label>Saved traveller</Label><select className="mt-1 h-10 w-full rounded-md border px-3" value={travellerId} onChange={(e) => { const found = travellers.find((item) => item.id === e.target.value); setTravellerId(e.target.value); if (found) setForm({ legalFirstName: found.legal_first_name, lastName: found.last_name, nationality: found.nationality, residenceCountry: found.residence_country, dateOfBirth: found.date_of_birth, passportNumber: found.passport_number, passportExpiryDate: found.passport_expiry_date }); }}><option value="">Add a traveller</option>{travellers.map((item) => <option key={item.id} value={item.id}>{item.legal_first_name} {item.last_name}</option>)}</select></div>}
        {[['legalFirstName','Legal first name'],['lastName','Last name'],['nationality','Passport nationality'],['residenceCountry','Country of residence'],['dateOfBirth','Date of birth'],['passportNumber','Passport number'],['passportExpiryDate','Passport expiry date']].map(([key,label]) => <div key={key}><Label>{label}</Label><Input className="mt-1" type={key.includes('Date') ? 'date' : 'text'} value={form[key] || ''} onChange={(e) => update(key, e.target.value)} /></div>)}
      </div>}
      {step === 1 && <div className="grid gap-4 md:grid-cols-2">{[['originCountry','Departure country'],['destinationCountry','Destination country'],['departureDate','Departure date'],['returnDate','Return date']].map(([key,label]) => <div key={key}><Label>{label}</Label><Input className="mt-1" type={key.includes('Date') ? 'date' : 'text'} value={trip[key as keyof typeof trip]} onChange={(e) => setTrip((current) => ({ ...current, [key]: e.target.value }))} /></div>)}<div><Label>Travel purpose</Label><select className="mt-1 h-10 w-full rounded-md border px-3" value={trip.purpose} onChange={(e) => setTrip((current) => ({ ...current, purpose: e.target.value }))}><option value="TOURISM">Tourism</option><option value="BUSINESS">Business</option><option value="VISIT">Visit</option></select></div></div>}
      {step === 2 && <div className="space-y-4">{result ? <><Badge variant={result.verified ? "default" : "secondary"}>{result.status.replaceAll('_',' ')}</Badge><p className="text-slate-700">{result.message}</p>{result.rule && <p>Visa type: <strong>{result.rule.visa_type || "To be confirmed"}</strong>{result.rule.processing_time_min ? ` · Estimated processing: ${result.rule.processing_time_min}–${result.rule.processing_time_max || result.rule.processing_time_min} working days` : ""}</p>}<p className="text-sm text-slate-500">{VISA_DISCLAIMER}</p></> : <p>Continue from destination to check verified requirements.</p>}</div>}
      {step === 3 && <div className="space-y-3"><p className="text-sm text-slate-600">Your secure Document Vault is available in the portal. Upload only requested files; existing valid files can be reused during Jay review.</p>{result?.documents?.length ? result.documents.map((doc) => <div key={doc.document_type} className="rounded-lg border p-3"><strong>{doc.document_type}</strong> — {doc.required ? "Required" : "Optional"}{doc.instructions ? ` · ${doc.instructions}` : ""}</div>) : <p>Checklist will be confirmed by a Jay specialist.</p>}</div>}
      {step === 4 && <div><label className="flex items-center gap-3 rounded-lg border p-4"><input type="checkbox" checked={insurance} onChange={(e) => setInsurance(e.target.checked)} /> Request travel insurance assistance for this trip</label><p className="mt-4 text-sm text-slate-500">{INSURANCE_DISCLAIMER}</p></div>}
      {step === 5 && <div className="grid gap-4 md:grid-cols-2"><a className="rounded-lg border p-5 font-semibold text-primary hover:bg-muted" href="/flights/search">Add Flight →</a><a className="rounded-lg border p-5 font-semibold text-primary hover:bg-muted" href="/hotels">Add Hotel →</a><p className="md:col-span-2 text-sm text-slate-600">Already booked elsewhere? Upload your itinerary or reservation to the Document Vault after creating your application.</p></div>}
      {step === 6 && <div className="space-y-3"><p><strong>{trip.originCountry || "Origin"}</strong> → <strong>{trip.destinationCountry || "Destination"}</strong></p><p>Traveller: {selected ? `${selected.legal_first_name} ${selected.last_name}` : `${form.legalFirstName} ${form.lastName}`}</p><p>Visa: {result?.status?.replaceAll('_',' ') || "Specialist verification required"}</p><p>Insurance assistance: {insurance ? "Requested" : "Not requested"}</p><p className="text-sm text-slate-500">Payment is requested separately only after Jay confirms the applicable service and price.</p></div>}
      {notice && <p role="status" aria-live="polite" className="rounded-md bg-muted p-3 text-sm">{notice}</p>}
      <div className="flex flex-wrap justify-between gap-3 border-t pt-5"><Button variant="outline" disabled={step === 0 || busy} onClick={() => setStep((value) => value - 1)}>Back</Button><div className="flex gap-2"><Button variant="outline" disabled={busy} onClick={saveLater}>Save & Continue Later</Button><Button disabled={busy || Boolean(createdApplicationId)} onClick={continueStep}>{createdApplicationId ? "Application created" : step === 6 ? "Create application" : "Continue"}</Button></div></div>
    </CardContent></Card>
  </div>;
}
