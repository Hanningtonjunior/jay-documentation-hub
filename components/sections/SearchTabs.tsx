"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plane, Building2, FileCheck, Users, Search, Calendar, MapPin, ArrowLeftRight } from "lucide-react";

type TabId = "flights" | "hotels" | "visa" | "advisor";

const TABS: { id: TabId; label: string; Icon: typeof Plane }[] = [
  { id: "flights",  label: "Flights",        Icon: Plane },
  { id: "hotels",   label: "Hotels",         Icon: Building2 },
  { id: "visa",     label: "Visa Services",  Icon: FileCheck },
  { id: "advisor",  label: "Travel Advisor", Icon: Users },
];

// Shared field styles — clean, premium feel
const inputCls = "w-full px-4 py-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all duration-200 shadow-sm";
const selectCls = `${inputCls} appearance-none cursor-pointer`;
const labelCls = "block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {children}
    </div>
  );
}

function SearchButton({ label = "Search" }: { label?: string }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02, boxShadow: "0 10px 36px rgba(37,99,235,0.35)" }}
      whileTap={{ scale: 0.97 }}
      className="w-full sm:w-auto px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 text-sm transition-colors duration-200"
    >
      <Search className="w-4 h-4" />
      {label}
    </motion.button>
  );
}

function FlightsForm() {
  const [tripType, setTripType] = useState<"return" | "oneway" | "multi">("return");
  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {(["return", "oneway", "multi"] as const).map(t => (
          <button key={t} onClick={() => setTripType(t)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-200 ${tripType === t ? "bg-blue-600 text-white shadow-sm" : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}>
            {t === "return" ? "Return" : t === "oneway" ? "One Way" : "Multi-city"}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr_1fr_1fr] gap-3 items-end">
        <Field label="From">
          <div className="relative">
            <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="City or airport" className={`${inputCls} pl-10`} defaultValue="" />
          </div>
        </Field>

        {/* Swap button */}
        <div className="hidden lg:flex items-end pb-[3px]">
          <button className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-200 flex items-center justify-center shadow-sm transition-all duration-200">
            <ArrowLeftRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>

        <Field label="To">
          <div className="relative">
            <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="City or airport" className={`${inputCls} pl-10`} />
          </div>
        </Field>
        <Field label="Departure">
          <div className="relative">
            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="date" className={`${inputCls} pl-10`} />
          </div>
        </Field>
        {tripType === "return" ? (
          <Field label="Return">
            <div className="relative">
              <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="date" className={`${inputCls} pl-10`} />
            </div>
          </Field>
        ) : (
          <Field label="Class">
            <select className={selectCls}>
              <option>Economy</option>
              <option>Premium Economy</option>
              <option>Business</option>
              <option>First Class</option>
            </select>
          </Field>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <Field label="Adults">
          <select className={selectCls}>{[1,2,3,4,5,6].map(n=><option key={n}>{n} Adult{n>1?"s":""}</option>)}</select>
        </Field>
        <Field label="Children">
          <select className={selectCls}>{[0,1,2,3,4].map(n=><option key={n}>{n} {n===1?"Child":"Children"}</option>)}</select>
        </Field>
        <Field label="Cabin Class">
          <select className={selectCls}>
            <option>Economy</option>
            <option>Premium Economy</option>
            <option>Business</option>
            <option>First Class</option>
          </select>
        </Field>
        <div className="flex justify-end">
          <SearchButton label="Search Flights" />
        </div>
      </div>
    </div>
  );
}

function HotelsForm() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <Field label="Destination">
          <div className="relative">
            <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="City, hotel or area" className={`${inputCls} pl-10`} />
          </div>
        </Field>
        <Field label="Check-in">
          <div className="relative">
            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="date" className={`${inputCls} pl-10`} />
          </div>
        </Field>
        <Field label="Check-out">
          <div className="relative">
            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="date" className={`${inputCls} pl-10`} />
          </div>
        </Field>
        <Field label="Guests & Rooms">
          <select className={selectCls}>
            {["1 Guest, 1 Room","2 Guests, 1 Room","3 Guests, 2 Rooms","4 Guests, 2 Rooms","6 Guests, 3 Rooms"].map(v=><option key={v}>{v}</option>)}
          </select>
        </Field>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <Field label="Star Rating">
          <select className={selectCls}><option>Any Rating</option><option>5 Stars</option><option>4+ Stars</option><option>3+ Stars</option></select>
        </Field>
        <Field label="Price Range">
          <select className={selectCls}>
            <option>Any Price</option><option>Under $100/night</option><option>$100 – $250/night</option><option>$250 – $500/night</option><option>$500+/night</option>
          </select>
        </Field>
        <div className="flex justify-end"><SearchButton label="Search Hotels" /></div>
      </div>
    </div>
  );
}

function VisaForm() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Field label="Your Nationality">
          <select className={selectCls}>
            <option>Select country</option>
            {["United Kingdom","United States","Canada","Australia","India","South Africa","UAE","Nigeria"].map(c=><option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Destination Country">
          <select className={selectCls}>
            <option>Select country</option>
            {["United Arab Emirates","United Kingdom","Schengen Area","USA","Canada","Australia","Singapore","Japan"].map(c=><option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Travel Purpose">
          <select className={selectCls}>
            <option>Tourism</option><option>Business</option><option>Study</option><option>Family Visit</option><option>Transit</option><option>Medical</option>
          </select>
        </Field>
        <Field label="Travel Date">
          <div className="relative">
            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="date" className={`${inputCls} pl-10`} />
          </div>
        </Field>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <Field label="Duration of Stay">
          <select className={selectCls}><option>Up to 7 days</option><option>8–14 days</option><option>15–30 days</option><option>31–90 days</option><option>90+ days</option></select>
        </Field>
        <Field label="Number of Applicants">
          <select className={selectCls}>{[1,2,3,4,5].map(n=><option key={n}>{n} Applicant{n>1?"s":""}</option>)}</select>
        </Field>
        <div className="flex justify-end"><SearchButton label="Check Eligibility" /></div>
      </div>
    </div>
  );
}

function AdvisorForm() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Field label="Destination">
          <div className="relative">
            <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Where do you want to go?" className={`${inputCls} pl-10`} />
          </div>
        </Field>
        <Field label="Travel Month">
          <select className={selectCls}>
            {["January","February","March","April","May","June","July","August","September","October","November","December"].map(m=><option key={m}>{m}</option>)}
          </select>
        </Field>
        <Field label="Duration">
          <select className={selectCls}><option>1 week</option><option>2 weeks</option><option>3 weeks</option><option>1 month</option><option>Open-ended</option></select>
        </Field>
        <Field label="Budget per Person">
          <select className={selectCls}><option>Under $1,000</option><option>$1,000–$2,500</option><option>$2,500–$5,000</option><option>$5,000–$10,000</option><option>$10,000+</option></select>
        </Field>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <Field label="Travel Interests">
          <input type="text" placeholder="e.g. beaches, culture, adventure, food..." className={inputCls} />
        </Field>
        <Field label="Party Size">
          <select className={selectCls}><option>Solo</option><option>Couple</option><option>Small Group (3–6)</option><option>Large Group (7+)</option><option>Family with Kids</option></select>
        </Field>
        <div className="flex justify-end"><SearchButton label="Find My Advisor" /></div>
      </div>
    </div>
  );
}

const TAB_FORMS: Record<TabId, React.ReactNode> = {
  flights: <FlightsForm />,
  hotels: <HotelsForm />,
  visa: <VisaForm />,
  advisor: <AdvisorForm />,
};

export function SearchTabs() {
  const [active, setActive] = useState<TabId>("flights");

  return (
    <section className="relative z-10 -mt-16 px-4 sm:px-6 lg:px-8 pb-0">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="bg-white rounded-3xl overflow-hidden"
          style={{ boxShadow: "0 32px 80px rgba(15,23,42,0.18), 0 8px 24px rgba(37,99,235,0.08)" }}
        >
          {/* Tab bar */}
          <div className="flex overflow-x-auto bg-slate-50 border-b border-slate-100">
            {TABS.map(tab => {
              const isActive = active === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActive(tab.id)}
                  className={`relative flex items-center gap-2.5 px-6 sm:px-8 py-4 text-sm font-semibold whitespace-nowrap transition-colors duration-200 flex-1 justify-center ${
                    isActive ? "text-blue-600 bg-white" : "text-slate-400 hover:text-slate-600 hover:bg-white/50"
                  }`}
                >
                  <tab.Icon className={`w-4 h-4 ${isActive ? "text-blue-600" : "text-slate-400"}`} />
                  {tab.label}
                  {isActive && (
                    <motion.div
                      layoutId="tab-underline"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Form */}
          <div className="p-6 sm:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
              >
                {TAB_FORMS[active]}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default SearchTabs;
