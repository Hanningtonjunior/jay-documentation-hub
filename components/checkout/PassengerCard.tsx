"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const passengerSchema = z.object({
  passengerType: z.enum(["Adult", "Child", "Infant"]),
  title: z.enum(["Mr", "Mrs", "Ms", "Dr"]),
  firstName: z.string().trim().min(1, "First name is required").max(20),
  middleName: z.string().trim().max(20).optional(),
  lastName: z.string().trim().min(1, "Last name is required").max(20),
  gender: z.enum(["Male", "Female"]),
  dateOfBirth: z.string().regex(datePattern, "Date of birth is required").refine((value) => Date.parse(value) < Date.now(), "Date of birth must be in the past"),
  nationality: z.string().trim().min(2, "Nationality is required").max(80),
  passportNumber: z.string().trim().min(1, "Passport number is required").max(30),
  passportExpiry: z.string().regex(datePattern, "Passport expiry is required").refine((value) => Date.parse(value) > Date.now(), "Passport must not be expired"),
  countryOfIssue: z.string().trim().min(2, "Country of issue is required").max(80),
  contactEmail: z.string().trim().email("Enter a valid email"),
  contactPhone: z.string().trim().min(7, "Enter a valid phone number").max(30),
  mealPreference: z.string().trim().max(80).optional(),
  specialAssistance: z.string().trim().max(240).optional(),
  loyaltyAirlineIataCode: z.string().trim().regex(/^[A-Za-z0-9]{2}$/, "Use the airline's two-character IATA code").or(z.literal("")).optional(),
  loyaltyNumber: z.string().trim().max(40).optional(),
}).superRefine((passenger, context) => {
  if (Boolean(passenger.loyaltyAirlineIataCode) !== Boolean(passenger.loyaltyNumber)) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "Enter both the airline code and loyalty number", path: [passenger.loyaltyAirlineIataCode ? "loyaltyNumber" : "loyaltyAirlineIataCode"] });
  }
});

type Passenger = z.infer<typeof passengerSchema>;
type OfferPassenger = { type?: string };
type StoredOffer = { id: string; passengers?: OfferPassenger[] };

const defaults: Passenger = {
  passengerType: "Adult",
  title: "Mr",
  firstName: "",
  middleName: "",
  lastName: "",
  gender: "Male",
  dateOfBirth: "",
  nationality: "",
  passportNumber: "",
  passportExpiry: "",
  countryOfIssue: "",
  contactEmail: "",
  contactPhone: "",
  mealPreference: "",
  specialAssistance: "",
  loyaltyAirlineIataCode: "",
  loyaltyNumber: "",
};

function passengerType(type?: string): Passenger["passengerType"] {
  if (type === "child") return "Child";
  if (type === "infant_without_seat") return "Infant";
  return "Adult";
}

function readPassengers() {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem("bookingPassengers") || "[]");
    return Array.isArray(value) ? value as Passenger[] : [];
  } catch {
    return [];
  }
}

export default function PassengerCard() {
  const [offer, setOffer] = useState<StoredOffer | null>(null);
  const [passengers, setPassengers] = useState<Passenger[]>([]);
  const [message, setMessage] = useState("");
  const form = useForm<Passenger>({ resolver: zodResolver(passengerSchema), defaultValues: defaults });
  const expectedCount = offer?.passengers?.length || 0;
  const complete = expectedCount > 0 && passengers.length >= expectedCount;
  const nextType = useMemo(() => passengerType(offer?.passengers?.[passengers.length]?.type), [offer, passengers.length]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("selectedOffer");
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === "object" && typeof (parsed as { id?: unknown }).id === "string") {
        const selected = parsed as StoredOffer;
        const saved = readPassengers();
        setOffer(selected);
        setPassengers(saved);
        form.reset({ ...defaults, passengerType: passengerType(selected.passengers?.[saved.length]?.type) });
      }
    } catch {
      setMessage("The selected offer could not be loaded. Search for a flight again.");
    }
  }, [form]);

  function savePassenger(data: Passenger) {
    if (!offer || complete) return;
    if (data.passengerType !== nextType) {
      setMessage(`Passenger ${passengers.length + 1} must remain ${nextType.toLowerCase()} for this offer.`);
      return;
    }
    const next = [...passengers, data];
    sessionStorage.setItem("bookingPassengers", JSON.stringify(next));
    sessionStorage.setItem("duffelPassengers", JSON.stringify(next));
    setPassengers(next);
    const followingType = passengerType(offer.passengers?.[next.length]?.type);
    form.reset({ ...defaults, passengerType: followingType, contactEmail: data.contactEmail, contactPhone: data.contactPhone });
    setMessage(next.length >= expectedCount ? "All traveller details are ready for payment." : `Passenger ${next.length} saved.`);
    window.dispatchEvent(new Event("passenger-updated"));
  }

  function clearPassengers() {
    sessionStorage.removeItem("bookingPassengers");
    sessionStorage.removeItem("duffelPassengers");
    setPassengers([]);
    form.reset({ ...defaults, passengerType: passengerType(offer?.passengers?.[0]?.type) });
    setMessage("Passenger details cleared.");
    window.dispatchEvent(new Event("passenger-updated"));
  }

  if (!offer) return <section className="rounded-2xl bg-white p-6 shadow-xl"><h2 className="text-2xl font-bold">Traveller Details</h2><p className="mt-3 text-sm text-slate-600">Select a flight before entering traveller details.</p>{message ? <p className="mt-2 text-sm text-red-600">{message}</p> : null}</section>;

  const fieldError = (key: keyof Passenger) => form.formState.errors[key]?.message;
  return (
    <section className="rounded-2xl bg-white p-6 shadow-xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-2xl font-bold">Traveller Details</h2><p className="mt-1 text-sm text-slate-600">{passengers.length} of {expectedCount} travellers saved</p></div>
        {passengers.length ? <Button type="button" variant="outline" onClick={clearPassengers}>Clear all</Button> : null}
      </div>

      {passengers.length ? <div className="mt-5 grid gap-2 sm:grid-cols-2">{passengers.map((passenger, index) => <div key={`${passenger.firstName}-${passenger.lastName}-${index}`} className="rounded-lg border bg-slate-50 p-3 text-sm"><strong>{index + 1}. {passenger.firstName} {passenger.lastName}</strong><span className="ml-2 text-slate-500">{passenger.passengerType}</span></div>)}</div> : null}

      {!complete ? (
        <form onSubmit={form.handleSubmit(savePassenger)} className="mt-6 grid gap-5 md:grid-cols-2">
          <div><Label htmlFor="passengerType">Passenger type</Label><Input id="passengerType" value={nextType} readOnly className="mt-2 bg-slate-50" /><input type="hidden" {...form.register("passengerType")} /></div>
          <div><Label htmlFor="title">Title</Label><select id="title" className="mt-2 h-10 w-full rounded-md border px-3" {...form.register("title")}>{["Mr", "Mrs", "Ms", "Dr"].map((value) => <option key={value}>{value}</option>)}</select></div>
          <Field id="firstName" label="First name" error={fieldError("firstName")} register={form.register("firstName")} />
          <Field id="middleName" label="Middle name (optional)" error={fieldError("middleName")} register={form.register("middleName")} />
          <Field id="lastName" label="Last name" error={fieldError("lastName")} register={form.register("lastName")} />
          <div><Label htmlFor="gender">Gender</Label><select id="gender" className="mt-2 h-10 w-full rounded-md border px-3" {...form.register("gender")}>{["Male", "Female"].map((value) => <option key={value}>{value}</option>)}</select></div>
          <Field id="dateOfBirth" label="Date of birth" type="date" error={fieldError("dateOfBirth")} register={form.register("dateOfBirth")} />
          <Field id="nationality" label="Nationality" error={fieldError("nationality")} register={form.register("nationality")} />
          <Field id="passportNumber" label="Passport number" error={fieldError("passportNumber")} register={form.register("passportNumber")} />
          <Field id="passportExpiry" label="Passport expiry" type="date" error={fieldError("passportExpiry")} register={form.register("passportExpiry")} />
          <Field id="countryOfIssue" label="Passport country of issue" error={fieldError("countryOfIssue")} register={form.register("countryOfIssue")} />
          <Field id="contactEmail" label="Contact email" type="email" error={fieldError("contactEmail")} register={form.register("contactEmail")} />
          <Field id="contactPhone" label="Contact phone (international format)" type="tel" error={fieldError("contactPhone")} register={form.register("contactPhone")} />
          <div><Label htmlFor="mealPreference">Meal preference (request only)</Label><select id="mealPreference" className="mt-2 h-10 w-full rounded-md border px-3" {...form.register("mealPreference")}><option value="">No preference</option><option>Vegetarian</option><option>Vegan</option><option>Halal</option><option>Kosher</option><option>Gluten-free</option></select><p className="mt-1 text-xs text-slate-500">Requested, not guaranteed. This is not charged unless the airline returns a bookable paid service.</p></div>
          <Field id="specialAssistance" label="Accessibility or special-assistance request" error={fieldError("specialAssistance")} register={form.register("specialAssistance")} />
          <Field id="loyaltyAirlineIataCode" label="Loyalty airline code (optional)" error={fieldError("loyaltyAirlineIataCode")} register={form.register("loyaltyAirlineIataCode")} />
          <Field id="loyaltyNumber" label="Loyalty account number (optional)" error={fieldError("loyaltyNumber")} register={form.register("loyaltyNumber")} />
          <div className="md:col-span-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Meal and assistance preferences are recorded as requests and are not guaranteed by the airline. Loyalty details are sent to Duffel and the fare is repriced before payment.</div>
          <div className="md:col-span-2"><Button type="submit">Save traveller {passengers.length + 1}</Button></div>
        </form>
      ) : null}
      {message ? <p role="status" aria-live="polite" className="mt-5 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{message}</p> : null}
    </section>
  );
}

function Field({ id, label, type = "text", error, register }: { id: keyof Passenger; label: string; type?: string; error?: string; register: ReturnType<ReturnType<typeof useForm<Passenger>>["register"]> }) {
  return <div><Label htmlFor={id}>{label}</Label><Input id={id} type={type} className="mt-2" {...register} />{error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}</div>;
}
