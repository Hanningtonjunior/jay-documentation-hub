"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { FlightOffer } from "@/components/flights/FlightCard";

// ──────────────────────────────────────────────
// Zod Validation Schema & Constants (Zod 4.x compatible)
// ──────────────────────────────────────────────
const passengerTypeValues = ["Adult", "Child", "Infant"] as const;
const titleValues = ["Mr", "Mrs", "Ms", "Dr"] as const;
const genderValues = ["Male", "Female"] as const;
const mealValues = ["Standard", "Vegetarian", "Vegan", "Halal", "Kosher", "Gluten Free"] as const;

const passengerSchema = z.object({
  passengerType: z.enum(passengerTypeValues, {
    message: "Passenger type is required",
  }),
  title: z.enum(titleValues, {
    message: "Title is required",
  }),
  firstName: z
    .string()
    .min(1, "First name is required")
    .max(20, "First name must be 20 characters or less")
    .regex(/^[a-zA-Z\u00C0-\u024F\s'-]+$/, "First name contains invalid characters"),
  middleName: z
    .string()
    .max(20, "Middle name must be 20 characters or less")
    .regex(/^[a-zA-Z\u00C0-\u024F\s'-]*$/, "Middle name contains invalid characters")
    .optional()
    .or(z.literal("")),
  lastName: z
    .string()
    .min(1, "Last name is required")
    .max(20, "Last name must be 20 characters or less")
    .regex(/^[a-zA-Z\u00C0-\u024F\s'-]+$/, "Last name contains invalid characters"),
  gender: z.enum(genderValues, {
    message: "Gender is required",
  }),
  dateOfBirth: z
    .string()
    .min(1, "Date of birth is required")
    .refine((val) => {
      const date = new Date(val);
      return !isNaN(date.getTime());
    }, "Invalid date"),
  nationality: z.string().min(1, "Nationality is required"),
  passportNumber: z
    .string()
    .min(1, "Passport number is required")
    .max(20, "Passport number must be 20 characters or less")
    .regex(/^[a-zA-Z0-9]+$/, "Passport number must be alphanumeric"),
  passportExpiry: z
    .string()
    .min(1, "Passport expiry date is required")
    .refine((val) => {
      const date = new Date(val);
      if (isNaN(date.getTime())) return false;
      return date > new Date();
    }, "Passport must be valid and not expired"),
  countryOfIssue: z.string().min(1, "Country of issue is required"),
  knownTravellerNumber: z
    .string()
    .max(30, "Known Traveller Number must be 30 characters or less")
    .optional()
    .or(z.literal("")),
  frequentFlyerProgramme: z
    .string()
    .max(50, "Frequent flyer programme name is too long")
    .optional()
    .or(z.literal("")),
  frequentFlyerNumber: z
    .string()
    .max(30, "Frequent flyer number is too long")
    .optional()
    .or(z.literal("")),
  specialAssistance: z.array(z.string()).optional(),
  mealPreference: z.enum(mealValues, {
    message: "Meal preference is required",
  }),
  emergencyContactName: z
    .string()
    .min(1, "Emergency contact name is required")
    .max(100, "Name is too long"),
  emergencyContactPhone: z
    .string()
    .min(1, "Emergency contact phone is required")
    .regex(
      /^\+?[0-9\s\-()]{7,20}$/,
      "Enter a valid phone number"
    ),
  contactEmail: z
    .string()
    .min(1, "Email is required")
    .email("Enter a valid email address"),
  contactPhone: z
    .string()
    .min(1, "Contact phone is required")
    .regex(/^\+?[0-9\s\-()]{7,20}$/, "Enter a valid phone number"),
});

export type PassengerFormData = z.infer<typeof passengerSchema>;

// ──────────────────────────────────────────────
// Country Data List
// ──────────────────────────────────────────────
const COUNTRIES = [
  "Afghanistan", "Albania", "Algeria", "Andorra", "Angola", "Argentina", "Armenia",
  "Australia", "Austria", "Azerbaijan", "Bahrain", "Bangladesh", "Belarus", "Belgium",
  "Bhutan", "Bolivia", "Bosnia and Herzegovina", "Botswana", "Brazil", "Brunei",
  "Bulgaria", "Cambodia", "Cameroon", "Canada", "Chile", "China", "Colombia",
  "Costa Rica", "Croatia", "Cuba", "Cyprus", "Czech Republic", "Denmark", "Ecuador",
  "Egypt", "Estonia", "Ethiopia", "Fiji", "Finland", "France", "Georgia", "Germany",
  "Ghana", "Greece", "Hungary", "Iceland", "India", "Indonesia", "Iran", "Iraq",
  "Ireland", "Israel", "Italy", "Jamaica", "Japan", "Jordan", "Kazakhstan", "Kenya",
  "Kuwait", "Kyrgyzstan", "Laos", "Latvia", "Lebanon", "Libya", "Lithuania",
  "Luxembourg", "Malaysia", "Maldives", "Malta", "Mexico", "Moldova", "Monaco",
  "Mongolia", "Montenegro", "Morocco", "Myanmar", "Nepal", "Netherlands",
  "New Zealand", "Nigeria", "North Korea", "North Macedonia", "Norway", "Oman",
  "Pakistan", "Palestine", "Panama", "Peru", "Philippines", "Poland", "Portugal",
  "Qatar", "Romania", "Russia", "Saudi Arabia", "Serbia", "Singapore", "Slovakia",
  "Slovenia", "South Africa", "South Korea", "Spain", "Sri Lanka", "Sudan", "Sweden",
  "Switzerland", "Syria", "Taiwan", "Tajikistan", "Thailand", "Turkey",
  "Turkmenistan", "Uganda", "Ukraine", "United Arab Emirates", "United Kingdom",
  "United States", "Uruguay", "Uzbekistan", "Venezuela", "Vietnam", "Yemen", "Zimbabwe",
];

const FREQUENT_FLYER_PROGRAMMES = [
  "Emirates Skywards",
  "Qatar Airways Privilege Club",
  "Singapore Airlines KrisFlyer",
  "British Airways Executive Club",
  "Delta SkyMiles",
  "United MileagePlus",
  "American Airlines AAdvantage",
  "Lufthansa Miles & More",
  "Air France/KLM Flying Blue",
  "Etihad Guest",
  "Turkish Airlines Miles&Smiles",
  "Cathay Pacific Asia Miles",
  "Qantas Frequent Flyer",
  "Other",
];

// ──────────────────────────────────────────────
// Reusable UI Primitives with Animated Focus
// ──────────────────────────────────────────────
type InputProps = {
  label: string;
  error?: string;
  optional?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement>;

const Input = ({ label, error, optional, ...rest }: InputProps) => {
  const [focused, setFocused] = useState(false);

  return (
    <div className="relative">
      <label className="mb-1.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
        <span>{label}</span>
        {optional && <span className="text-[10px] font-normal italic text-slate-400">Optional</span>}
      </label>
      <div className="relative">
        <input
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={`w-full rounded-xl border bg-slate-50/50 px-3.5 py-3 text-sm font-medium text-slate-800 placeholder-slate-400
            transition-all duration-300 outline-none
            ${
              focused
                ? "border-sky-500 bg-white ring-4 ring-sky-500/10 shadow-sm"
                : error
                  ? "border-rose-400 bg-rose-50/30 ring-2 ring-rose-500/10"
                  : "border-slate-200 hover:border-slate-300 hover:bg-white"
            }`}
          {...rest}
        />
      </div>
      {error && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-500 animate-in fade-in slide-in-from-top-1">
          <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1zM7.5 4v5h1V4h-1zm0 6v1h1v-1h-1z" />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
};

type SelectProps = {
  label: string;
  options: readonly string[];
  error?: string;
  optional?: boolean;
} & React.SelectHTMLAttributes<HTMLSelectElement>;

const Select = ({ label, options, error, optional, ...rest }: SelectProps) => {
  const [focused, setFocused] = useState(false);

  return (
    <div className="relative">
      <label className="mb-1.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
        <span>{label}</span>
        {optional && <span className="text-[10px] font-normal italic text-slate-400">Optional</span>}
      </label>
      <div className="relative">
        <select
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={`w-full appearance-none rounded-xl border bg-slate-50/50 px-3.5 py-3 pr-10 text-sm font-medium text-slate-800
            transition-all duration-300 outline-none
            ${
              focused
                ? "border-sky-500 bg-white ring-4 ring-sky-500/10 shadow-sm"
                : error
                  ? "border-rose-400 bg-rose-50/30 ring-2 ring-rose-500/10"
                  : "border-slate-200 hover:border-slate-300 hover:bg-white"
            }`}
          {...rest}
        >
          <option value="" className="text-slate-400">Select option...</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
        <svg
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </div>
      {error && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-500 animate-in fade-in slide-in-from-top-1">
          <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1zM7.5 4v5h1V4h-1zm0 6v1h1v-1h-1z" />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
};

// ──────────────────────────────────────────────
// Searchable Dropdown
// ──────────────────────────────────────────────
type SearchableDropdownProps = {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  optional?: boolean;
  placeholder?: string;
};

const SearchableDropdown = ({
  label,
  options,
  value,
  onChange,
  error,
  optional,
  placeholder = "Search country...",
}: SearchableDropdownProps) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [highlightIdx, setHighlightIdx] = useState(-1);

  const filtered = options.filter((o) =>
    o.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (highlightIdx >= 0 && listRef.current) {
      const el = listRef.current.children[highlightIdx] as HTMLLIElement | undefined;
      el?.scrollIntoView({ block: "nearest" });
    }
  }, [highlightIdx]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "Enter") {
        setOpen(true);
        e.preventDefault();
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIdx((prev) => Math.min(prev + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIdx((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightIdx >= 0 && filtered[highlightIdx]) {
        selectItem(filtered[highlightIdx]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  const selectItem = (item: string) => {
    onChange(item);
    setSearch("");
    setOpen(false);
    inputRef.current?.blur();
    setHighlightIdx(-1);
  };

  const displayValue = value || "";

  return (
    <div className="relative" ref={containerRef}>
      <label className="mb-1.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
        <span>{label}</span>
        {optional && <span className="text-[10px] font-normal italic text-slate-400">Optional</span>}
      </label>
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={open ? search : displayValue}
          placeholder={open ? placeholder : "Select country..."}
          onChange={(e) => {
            setSearch(e.target.value);
            setHighlightIdx(0);
            if (!open) setOpen(true);
          }}
          onFocus={() => {
            setFocused(true);
            setOpen(true);
            setSearch("");
            setHighlightIdx(-1);
          }}
          onBlur={() => {
            setFocused(false);
            setTimeout(() => {
              if (!containerRef.current?.contains(document.activeElement)) {
                setOpen(false);
              }
            }, 150);
          }}
          onKeyDown={handleKeyDown}
          className={`w-full rounded-xl border bg-slate-50/50 px-3.5 py-3 pr-10 text-sm font-medium text-slate-800
            placeholder-slate-400 transition-all duration-300 outline-none
            ${
              focused || open
                ? "border-sky-500 bg-white ring-4 ring-sky-500/10 shadow-sm"
                : error
                  ? "border-rose-400 bg-rose-50/30 ring-2 ring-rose-500/10"
                  : "border-slate-200 hover:border-slate-300 hover:bg-white"
            }`}
        />
        <svg
          className={`pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </div>

      {open && (
        <ul
          ref={listRef}
          className="absolute z-50 mt-1.5 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200
            bg-white p-1 shadow-2xl shadow-slate-300/50 animate-in fade-in zoom-in-95"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-3 text-center text-sm italic text-slate-400">No matching countries found</li>
          ) : (
            filtered.map((item, idx) => (
              <li
                key={item}
                onMouseDown={() => selectItem(item)}
                onMouseEnter={() => setHighlightIdx(idx)}
                className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors ${
                  idx === highlightIdx
                    ? "bg-sky-50 font-medium text-sky-700"
                    : "text-slate-700 hover:bg-slate-50"
                } ${item === value ? "font-semibold text-sky-600" : ""}`}
              >
                <span>{item}</span>
                {item === value && (
                  <svg className="h-4 w-4 text-sky-600" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </li>
            ))
          )}
        </ul>
      )}

      {error && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-500 animate-in fade-in slide-in-from-top-1">
          <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1zM7.5 4v5h1V4h-1zm0 6v1h1v-1h-1z" />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
};

// ──────────────────────────────────────────────
// Step Definition for Option B (Wizard / Accordion)
// ──────────────────────────────────────────────
const STEPS = [
  { id: 0, title: "Personal Details", desc: "Name, gender & nationality", icon: "user" },
  { id: 1, title: "Travel Documents", desc: "Passport & loyalty numbers", icon: "passport" },
  { id: 2, title: "Preferences", desc: "Meals & special assistance", icon: "sparkles" },
  { id: 3, title: "Emergency & Contact", desc: "Contact details for alerts", icon: "phone" },
] as const;

// ──────────────────────────────────────────────
// Main Option B PassengerCard Component
// ──────────────────────────────────────────────
export default function PassengerCard() {
  const [activeStep, setActiveStep] = useState<number>(0);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState<PassengerFormData | null>(null);
  const [offer, setOffer] = useState<FlightOffer | null>(null);

  const [passengerCount, setPassengerCount] = useState(0);

useEffect(() => {
  const saved = sessionStorage.getItem("bookingPassengers");

  if (saved) {
    setPassengerCount(JSON.parse(saved).length);
  }
}, []);

useEffect(() => {
  const saved = sessionStorage.getItem("selectedOffer");

  if (saved) {
    setOffer(JSON.parse(saved) as FlightOffer);
  }
}, []);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    reset,
    formState: { errors },
  } = useForm<PassengerFormData>({
    resolver: zodResolver(passengerSchema),
    defaultValues: {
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
      knownTravellerNumber: "",
      frequentFlyerProgramme: "",
      frequentFlyerNumber: "",
      specialAssistance: [],
      mealPreference: "Standard",
      emergencyContactName: "",
      emergencyContactPhone: "",
      contactEmail: "",
      contactPhone: "",
    },
  });

  const specialAssistance = watch("specialAssistance") || [];
  const firstName = watch("firstName");
  const lastName = watch("lastName");
  const passengerType = watch("passengerType");

  useEffect(() => {
  const subscription = watch((value) => {
    sessionStorage.setItem(
      "passengerDetails",
      JSON.stringify(value)
    );

    window.dispatchEvent(
      new Event("passenger-updated")
    );
  });

  return () => subscription.unsubscribe();
}, [watch]);

  const toggleAssistance = (val: string) => {
    const current = specialAssistance;
    const updated = current.includes(val)
      ? current.filter((v) => v !== val)
      : [...current, val];
    setValue("specialAssistance", updated, { shouldValidate: true });
  };

  const errorFor = useCallback(
    (path: string): string | undefined => {
      const keys = path.split(".");
      let result: unknown = errors;
      for (const k of keys) {
        if (!result || typeof result !== "object") return undefined;
        result = (result as Record<string, unknown>)[k];
      }
      return (result as { message?: string } | undefined)?.message;
    },
    [errors]
  );

  // Validate fields for current step before proceeding
  const handleNextStep = async () => {
    let fieldsToValidate: (keyof PassengerFormData)[] = [];
    if (activeStep === 0) {
      fieldsToValidate = ["passengerType", "title", "firstName", "middleName", "lastName", "gender", "dateOfBirth", "nationality"];
    } else if (activeStep === 1) {
      fieldsToValidate = ["passportNumber", "passportExpiry", "countryOfIssue", "knownTravellerNumber", "frequentFlyerProgramme", "frequentFlyerNumber"];
    } else if (activeStep === 2) {
      fieldsToValidate = ["mealPreference", "specialAssistance"];
    }

    const isValid = await trigger(fieldsToValidate);
    if (isValid) {
      setActiveStep((prev) => Math.min(prev + 1, STEPS.length - 1));
    }
  };

  const onSubmit = (data: PassengerFormData) => {
  const passengers = JSON.parse(
    sessionStorage.getItem("bookingPassengers") || "[]"
  );

  const expectedPassengerCount = offer?.passengers?.length || 0;
  if (expectedPassengerCount && passengers.length >= expectedPassengerCount) {
    alert("All passengers for this offer have already been added.");
    return;
  }

  passengers.push(data);

  sessionStorage.setItem(
    "bookingPassengers",
    JSON.stringify(passengers)
  );

  // Latest passenger payload for Duffel order creation
  sessionStorage.setItem(
    "duffelPassengers",
    JSON.stringify(passengers)
  );

  window.dispatchEvent(
    new Event("passenger-updated")
  );

  setPassengerCount(passengers.length);
  setFormData(data);
  setSubmitted(true);
};

  // Check if a step has errors
  const stepHasErrors = (stepId: number) => {
    if (stepId === 0) {
      return Boolean(errors.passengerType || errors.title || errors.firstName || errors.lastName || errors.gender || errors.dateOfBirth || errors.nationality);
    }
    if (stepId === 1) {
      return Boolean(errors.passportNumber || errors.passportExpiry || errors.countryOfIssue);
    }
    if (stepId === 2) {
      return Boolean(errors.mealPreference);
    }
    if (stepId === 3) {
      return Boolean(errors.emergencyContactName || errors.emergencyContactPhone || errors.contactEmail || errors.contactPhone);
    }
    return false;
  };

  if (submitted && formData) {
    return (
      <div className="mx-auto w-full max-w-4xl animate-in fade-in zoom-in-95 duration-300">
        <div className="overflow-hidden rounded-3xl bg-white shadow-2xl shadow-slate-300/60 ring-1 ring-slate-200/60">
          {/* Boarding Pass Styled Confirmation Header */}
          <div className="relative bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 px-8 py-8 text-white">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500 text-white shadow-lg shadow-sky-500/30">
                  <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <span className="inline-block rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-500/30">
                    Option B · Verified &amp; Saved
                  </span>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight">Passenger Registered</h2>
                  <p className="text-sm text-slate-300">
                    Your information is ready for ticket issuance
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-white/10 px-4 py-3 backdrop-blur-md border border-white/10 text-right">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-sky-300">Flight Reference</p>
                <p className="font-mono text-lg font-bold tracking-wider text-white">{offer?.id || "Loading..."}</p>
              </div>
            </div>
          </div>

          {/* Ticket Body Preview */}
          <div className="p-8">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200/60">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Passenger Name</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {formData.title} {formData.firstName} {formData.middleName} {formData.lastName}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-800">
                  {formData.passengerType} ({formData.gender})
                </span>
              </div>

              <div className="rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200/60">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Passport Details</p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900">{formData.passportNumber}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Expires {formData.passportExpiry} · Issued by {formData.countryOfIssue}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200/60">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Preferences &amp; Contact</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">Meal: {formData.mealPreference}</p>
                <p className="mt-1 text-xs text-slate-500 truncate">{formData.contactEmail}</p>
                <p className="text-xs text-slate-500">{formData.contactPhone}</p>
              </div>
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-6">
              <span className="text-xs text-slate-400 font-medium">Option B · Interactive Multi-Step Suite</span>
              <button
                onClick={() => {
                  setSubmitted(false);
                  setFormData(null);
                  reset();
                  setActiveStep(0);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white
                  shadow-lg shadow-slate-900/20 transition-all hover:bg-sky-600 hover:shadow-sky-600/30 active:scale-95"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add Next Passenger
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl animate-in fade-in duration-300">
      {/* Card Container */}
      <div className="overflow-hidden rounded-3xl bg-white shadow-[0_20px_50px_rgba(15,23,42,0.08)] ring-1 ring-slate-200/60">

        {/* ── Top Airline Banner ── */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-6 py-6 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-600 text-white shadow-lg shadow-sky-500/20">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z" />
                </svg>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-bold">
  Passenger {passengerCount + 1}
</h2>

<p className="text-slate-500">
  Enter details exactly as shown on the passport.
</p>
                  <span className="rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-300 ring-1 ring-sky-500/30">
                    Option B
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  {firstName || lastName
                    ? `Editing: ${firstName} ${lastName} (${passengerType})`
                    : "Please fill in all required fields to complete your flight booking"}
                </p>
              </div>
            </div>
            <div className="hidden sm:flex flex-col items-end text-right">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-sky-400">
  {offer?.owner?.name || "Airline"}{" "}
  {offer?.slices?.[0]?.segments?.[0]?.marketing_carrier_flight_number}
</span>

<span className="text-xs font-medium text-slate-300">
  {offer?.passengers?.[0]?.cabin_class_marketing_name ||
    offer?.slices?.[0]?.fare_brand_name}
</span>
            </div>
          </div>
        </div>

        {/* ── Interactive Step Navigation Bar ── */}
        <div className="border-b border-slate-100 bg-slate-50/60 px-6 py-4 sm:px-8">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-4">
            {STEPS.map((step) => {
              const isActive = activeStep === step.id;
              const hasError = stepHasErrors(step.id);
              const isDone = activeStep > step.id && !hasError;

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActiveStep(step.id)}
                  className={`flex items-center gap-3 rounded-2xl p-3 text-left transition-all duration-200
                    ${
                      isActive
                        ? "bg-white ring-2 ring-sky-500 shadow-md shadow-slate-200/50"
                        : "hover:bg-white/80 hover:shadow-sm"
                    }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold transition-colors
                      ${
                        hasError
                          ? "bg-rose-100 text-rose-600 ring-1 ring-rose-300"
                          : isActive
                            ? "bg-sky-500 text-white shadow-sm shadow-sky-500/30"
                            : isDone
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-200/70 text-slate-600"
                      }`}
                  >
                    {hasError ? (
                      <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                    ) : isDone ? (
                      <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      step.id + 1
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className={`text-xs font-bold truncate ${isActive ? "text-slate-900" : "text-slate-600"}`}>
                      {step.title}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate hidden md:block">
                      {step.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Body Form ── */}
        <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-8 sm:px-8">

          {/* STEP 0: Personal Details */}
          {activeStep === 0 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">1. Personal Details</h3>
                  <p className="text-xs text-slate-500">Enter passenger name exactly as it appears on the government-issued passport</p>
                </div>
                <span className="text-xs font-semibold text-sky-600">Step 1 of 4</span>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <Select
                  label="Passenger Type *"
                  options={["Adult", "Child", "Infant"]}
                  error={errorFor("passengerType")}
                  {...register("passengerType")}
                />
                <Select
                  label="Title *"
                  options={["Mr", "Mrs", "Ms", "Dr"]}
                  error={errorFor("title")}
                  {...register("title")}
                />
                <Select
                  label="Gender *"
                  options={["Male", "Female", "Other"]}
                  error={errorFor("gender")}
                  {...register("gender")}
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <Input
                  label="First Name *"
                  placeholder="e.g. John"
                  error={errorFor("firstName")}
                  {...register("firstName")}
                />
                <Input
                  label="Middle Name"
                  placeholder="e.g. William"
                  optional
                  error={errorFor("middleName")}
                  {...register("middleName")}
                />
                <Input
                  label="Last Name *"
                  placeholder="e.g. Smith"
                  error={errorFor("lastName")}
                  {...register("lastName")}
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Input
                  label="Date of Birth *"
                  type="date"
                  error={errorFor("dateOfBirth")}
                  {...register("dateOfBirth")}
                />
                <SearchableDropdown
                  label="Nationality *"
                  options={COUNTRIES}
                  value={watch("nationality")}
                  onChange={(v) => setValue("nationality", v, { shouldValidate: true })}
                  error={errorFor("nationality")}
                  placeholder="Search nationality..."
                />
              </div>
            </div>
          )}

          {/* STEP 1: Travel Documents */}
          {activeStep === 1 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">2. Passport &amp; Loyalty</h3>
                  <p className="text-xs text-slate-500">Provide valid travel documents and frequent flyer numbers</p>
                </div>
                <span className="text-xs font-semibold text-sky-600">Step 2 of 4</span>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <Input
                  label="Passport Number *"
                  placeholder="e.g. A12345678"
                  error={errorFor("passportNumber")}
                  {...register("passportNumber")}
                />
                <Input
                  label="Passport Expiry Date *"
                  type="date"
                  error={errorFor("passportExpiry")}
                  {...register("passportExpiry")}
                />
                {watch("passportExpiry") &&
  (() => {
    const expiry = new Date(watch("passportExpiry"));
    const today = new Date();

    const sixMonths = new Date();
    sixMonths.setMonth(today.getMonth() + 6);

    if (expiry <= sixMonths) {
      return (
        <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3">
          <p className="text-sm font-semibold text-amber-800">
            ⚠ Passport expires within 6 months.
          </p>

          <p className="mt-1 text-xs text-amber-700">
            Some countries may deny entry if your passport has less than six
            months validity remaining.
          </p>
        </div>
      );
    }

    return null;
  })()}
                <SearchableDropdown
                  label="Country of Issue *"
                  options={COUNTRIES}
                  value={watch("countryOfIssue")}
                  onChange={(v) => setValue("countryOfIssue", v, { shouldValidate: true })}
                  error={errorFor("countryOfIssue")}
                  placeholder="Search country..."
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <Input
                  label="Known Traveller Number"
                  placeholder="e.g. KT123456789"
                  optional
                  error={errorFor("knownTravellerNumber")}
                  {...register("knownTravellerNumber")}
                />
                <Select
                  label="Frequent Flyer Programme"
                  options={FREQUENT_FLYER_PROGRAMMES}
                  optional
                  error={errorFor("frequentFlyerProgramme")}
                  {...register("frequentFlyerProgramme")}
                />
                <Input
                  label="Frequent Flyer Number"
                  placeholder="e.g. EK123456789"
                  optional
                  error={errorFor("frequentFlyerNumber")}
                  {...register("frequentFlyerNumber")}
                />
              </div>
            </div>
          )}

          {/* STEP 2: Preferences & Assistance */}
          {activeStep === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">3. Preferences &amp; Special Assistance</h3>
                  <p className="text-xs text-slate-500">Customize your inflight meal and airport assistance requirements</p>
                </div>
                <span className="text-xs font-semibold text-sky-600">Step 3 of 4</span>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Select
                  label="Meal Preference *"
                  options={["Standard", "Vegetarian", "Vegan", "Halal", "Kosher", "Gluten Free"]}
                  error={errorFor("mealPreference")}
                  {...register("mealPreference")}
                />
              </div>

              <div className="pt-2">
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Special Assistance Needs (Optional)
                </label>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {["Wheelchair", "Medical", "Visual", "Hearing"].map((item) => {
                    const active = specialAssistance.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleAssistance(item)}
                        className={`flex flex-col items-center justify-center gap-2 rounded-2xl border p-4 text-center transition-all duration-200
                          ${
                            active
                              ? "border-sky-500 bg-sky-50/80 text-sky-700 shadow-sm ring-2 ring-sky-500/20"
                              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                          }`}
                      >
                        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${active ? "bg-sky-500 text-white" : "bg-slate-100 text-slate-500"}`}>
                          {item === "Wheelchair" && (
                            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                              <circle cx="12" cy="4" r="2" />
                              <path d="M19 13v-2a2 2 0 00-2-2H9c-1.1 0-2 .9-2 2v8a2 2 0 002 2h3l3 3" />
                              <circle cx="9" cy="18" r="3" />
                            </svg>
                          )}
                          {item === "Medical" && (
                            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                              <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                            </svg>
                          )}
                          {item === "Visual" && (
                            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          )}
                          {item === "Hearing" && (
                            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                              <path d="M18.36 6.64a9 9 0 010 12.72M15.54 9.46a5 5 0 010 7.07M12 12h.01" />
                            </svg>
                          )}
                        </div>
                        <span className="text-xs font-bold">{item}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Emergency & Contact Details */}
          {activeStep === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">4. Contact &amp; Emergency</h3>
                  <p className="text-xs text-slate-500">We will use these details to send ticket receipts and flight status updates</p>
                </div>
                <span className="text-xs font-semibold text-sky-600">Step 4 of 4</span>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Input
                  label="Contact Email *"
                  type="email"
                  placeholder="you@example.com"
                  error={errorFor("contactEmail")}
                  {...register("contactEmail")}
                />
                <Input
                  label="Contact Phone *"
                  type="tel"
                  placeholder="+1 234 567 8900"
                  error={errorFor("contactPhone")}
                  {...register("contactPhone")}
                />
              </div>

              <div className="pt-2">
                <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-400">Emergency Contact Person</h4>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Input
                    label="Emergency Contact Name *"
                    placeholder="e.g. Jane Smith"
                    error={errorFor("emergencyContactName")}
                    {...register("emergencyContactName")}
                  />
                  <Input
                    label="Emergency Contact Phone *"
                    type="tel"
                    placeholder="+1 234 567 8900"
                    error={errorFor("emergencyContactPhone")}
                    {...register("emergencyContactPhone")}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ── Step Footer Navigation ── */}
          <div className="mt-10 flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => reset()}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold
                  text-slate-500 shadow-sm transition-all hover:bg-slate-50 hover:text-slate-800 active:scale-95"
              >
                Reset All Fields
              </button>
            </div>

            <div className="flex items-center justify-end gap-3">
              {activeStep > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveStep((prev) => Math.max(0, prev - 1))}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold
                    text-slate-700 shadow-sm transition-all hover:bg-slate-50 active:scale-95"
                >
                  Previous Step
                </button>
              )}

              {activeStep < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-semibold
                    text-white shadow-lg shadow-slate-900/20 transition-all hover:bg-sky-600 hover:shadow-sky-600/30 active:scale-95"
                >
                  <span>Continue to {STEPS[activeStep + 1]?.title}</span>
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </button>
              ) : (
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-7 py-2.5
                    text-sm font-bold text-white shadow-lg shadow-sky-500/30 transition-all
                    hover:from-sky-600 hover:to-indigo-700 hover:shadow-xl active:scale-95"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Complete &amp; Save Passenger</span>
                </button>
              )}
            </div>
          </div>

        </form>
      </div>
    </div>
  );
}
