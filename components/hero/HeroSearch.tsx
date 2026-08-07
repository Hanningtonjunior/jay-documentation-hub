"use client";

import { useRouter } from "next/navigation";
import {
  MapPin,
  PlaneTakeoff,
  PlaneLanding,
  CalendarDays,
  Users,
  Search,
  type LucideIcon,
} from "lucide-react";

import AirportAutocomplete from "./AirportAutocomplete";

import { memo, useId, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { SEARCH_TABS } from "./hero.data";
import type { SearchTabId } from "./hero.types";
import { cn } from "@/lib/utils";

interface FieldConfig {
  id: string;
  label: string;
  placeholder: string;
  icon: LucideIcon;
  type: "text" | "date" | "select";
  /** Column span on large screens. */
  span?: string;
  options?: string[];
}

const TAB_FIELDS: Record<SearchTabId, FieldConfig[]> = {
  flights: [
    { id: "origin", label: "Origin", placeholder: "Kampala (EBB)", icon: PlaneTakeoff, type: "text" },
    { id: "destination", label: "Destination", placeholder: "Dubai (DXB)", icon: PlaneLanding, type: "text" },
    { id: "departure", label: "Departure", placeholder: "", icon: CalendarDays, type: "date" },
    { id: "return", label: "Return", placeholder: "", icon: CalendarDays, type: "date" },
    { id: "travellers", label: "Travellers", placeholder: "", icon: Users, type: "select", options: ["1 Adult", "2 Adults", "2 Adults · 1 Child", "Family (4)"] },
  ],
  hotels: [
    { id: "destination", label: "Destination", placeholder: "Where to?", icon: MapPin, type: "text", span: "lg:col-span-2" },
    { id: "checkin", label: "Check in", placeholder: "", icon: CalendarDays, type: "date" },
    { id: "checkout", label: "Check out", placeholder: "", icon: CalendarDays, type: "date" },
    { id: "guests", label: "Guests", placeholder: "", icon: Users, type: "select", options: ["1 Guest", "2 Guests", "Family Room", "Group"] },
  ],
  visa: [
    { id: "nationality", label: "Nationality", placeholder: "Uganda", icon: MapPin, type: "text" },
    { id: "destination", label: "Destination", placeholder: "Schengen Area", icon: PlaneLanding, type: "text" },
    { id: "traveldate", label: "Travel Date", placeholder: "", icon: CalendarDays, type: "date" },
    { id: "visatype", label: "Visa Type", placeholder: "", icon: Users, type: "select", options: ["Tourist", "Business", "Student", "Work"] },
    { id: "applicants", label: "Applicants", placeholder: "", icon: Users, type: "select", options: ["1 Applicant", "2 Applicants", "Family", "Group"] },
  ],
  packages: [
    { id: "origin", label: "Origin", placeholder: "Kampala (EBB)", icon: PlaneTakeoff, type: "text" },
    { id: "destination", label: "Destination", placeholder: "Maldives", icon: PlaneLanding, type: "text" },
    { id: "departure", label: "Departure", placeholder: "", icon: CalendarDays, type: "date" },
    { id: "return", label: "Return", placeholder: "", icon: CalendarDays, type: "date" },
    { id: "travellers", label: "Travellers", placeholder: "", icon: Users, type: "select", options: ["2 Adults", "Honeymoon", "Family (4)", "Group"] },
  ],
};

function HeroSearchComponent() {
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState<SearchTabId>("flights");
  const baseId = useId();
  const fields = TAB_FIELDS[active];
  const router = useRouter();

  return (
    <motion.section
      aria-label="Travel search"
      initial={reduceMotion ? false : { opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.7, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-10 w-full rounded-[1.75rem] border border-white/30 bg-white/15 p-3 shadow-[0_30px_80px_-30px_rgba(2,6,23,0.7)] backdrop-blur-2xl dark:bg-white/10 sm:p-4"
    >
      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Search category"
        className="flex flex-wrap gap-1.5 rounded-2xl bg-black/10 p-1.5 backdrop-blur-sm"
      >
        {SEARCH_TABS.map((tab) => {
          const Icon = tab.icon;
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              onClick={() => setActive(tab.id)}
              className={cn(
                "relative flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
                selected ? "text-brand-700" : "text-white/85 hover:text-white",
              )}
            >
              {selected && (
                <motion.span
                  layoutId="hero-search-tab"
                  className="absolute inset-0 rounded-xl bg-white shadow-md"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <span className="relative flex items-center gap-2">
                <Icon className="h-4 w-4" aria-hidden="true" />
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Fields */}
      <form
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${active}`}
        onSubmit={(e) => {
  e.preventDefault();

  if (active === "flights") {
    router.push("/flights/search");
    return;
  }

  if (active === "hotels") {
    router.push("/hotels");
    return;
  }

  if (active === "visa") {
    router.push("/visa-assistance");
    return;
  }

  if (active === "packages") {
    router.push("/services");
    return;
  }
}}
        className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12"
      >
        {fields.map((field) => {
          const Icon = field.icon;
          const fieldId = `${baseId}-${field.id}`;
          return (
            <div
              key={field.id}
              className={cn(
                "group flex flex-col rounded-2xl bg-white/85 px-4 py-2.5 text-left ring-1 ring-inset ring-white/40 transition-colors focus-within:ring-2 focus-within:ring-brand-400 dark:bg-slate-900/70",
                field.span ?? "lg:col-span-2",
              )}
            >
              <label
                htmlFor={fieldId}
                className="text-[0.7rem] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300"
              >
                {field.label}
              </label>
              <div className="mt-0.5 flex items-center gap-2">
                <Icon className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-300" aria-hidden="true" />
                {active === "flights" &&
(field.id === "origin" || field.id === "destination") ? (

  <AirportAutocomplete
    label=""
    placeholder={field.placeholder}
  />

) : field.type === "select" ? (

  <select
    id={fieldId}
    defaultValue={field.options?.[0]}
    className="w-full bg-transparent text-sm font-medium text-slate-900 outline-none dark:text-white"
  >
    {field.options?.map((opt) => (
      <option key={opt}>{opt}</option>
    ))}
  </select>

) : (

  <input
    id={fieldId}
    type={field.type}
    placeholder={field.placeholder}
    className="w-full bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none dark:text-white dark:placeholder:text-slate-500"
  />

)}
              </div>
            </div>
          );
        })}

        <button
          type="submit"
          className="group col-span-1 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand-500 to-brand-700 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_18px_40px_-14px_rgba(21,92,245,0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_48px_-12px_rgba(21,92,245,0.9)] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 sm:col-span-2 lg:col-span-2"
        >
          <Search className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" aria-hidden="true" />
          Search
        </button>
      </form>
    </motion.section>
  );
}

export const HeroSearch = memo(HeroSearchComponent);
export default HeroSearch;
