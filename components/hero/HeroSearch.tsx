"use client";

import { memo, useId, useState } from "react";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { SEARCH_TABS } from "./hero.data";
import type { SearchTabId } from "./hero.types";
import { cn } from "@/lib/utils";

const ACTIONS: Record<SearchTabId, { href: string; title: string; description: string; cta: string }> = {
  flights: { href: "/flights/search", title: "Search current flight offers", description: "Enter airports, dates and travellers on the live Duffel search page.", cta: "Search flights" },
  hotels: { href: "/hotels", title: "Request hotel support", description: "Send destination, dates, guests and budget for team review.", cta: "Open hotel request" },
  visa: { href: "/visa-assistance", title: "Get visa-document assistance", description: "Request guidance or start a saved traveller and document workflow.", cta: "Open visa assistance" },
  packages: { href: "/services", title: "Browse published services", description: "View services currently enabled by the Jay Documentation Hub team.", cta: "View services" },
};

function HeroSearchComponent() {
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState<SearchTabId>("flights");
  const baseId = useId();
  const action = ACTIONS[active];

  return (
    <motion.section
      aria-label="Travel services"
      initial={reduceMotion ? false : { opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.7, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-10 w-full rounded-[1.75rem] border border-white/30 bg-white/15 p-3 shadow-[0_30px_80px_-30px_rgba(2,6,23,0.7)] backdrop-blur-2xl dark:bg-white/10 sm:p-4"
    >
      <div role="tablist" aria-label="Service category" className="flex flex-wrap gap-1.5 rounded-2xl bg-black/10 p-1.5 backdrop-blur-sm">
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
              className={cn("relative flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70", selected ? "text-brand-700" : "text-white/85 hover:text-white")}
            >
              {selected ? <motion.span layoutId="hero-search-tab" className="absolute inset-0 rounded-xl bg-white shadow-md" transition={{ type: "spring", stiffness: 380, damping: 30 }} /> : null}
              <span className="relative flex items-center gap-2"><Icon className="h-4 w-4" aria-hidden="true" />{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${active}`} className="mt-3 flex flex-col gap-4 rounded-2xl bg-white/90 p-5 text-slate-900 sm:flex-row sm:items-center sm:justify-between dark:bg-slate-900/85 dark:text-white">
        <div>
          <h2 className="font-bold">{action.title}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{action.description}</p>
        </div>
        <motion.a href={action.href} whileHover={reduceMotion ? undefined : { y: -2 }} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-brand-700 px-5 py-3 text-sm font-semibold text-white shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300">
          {action.cta}<ArrowRight className="h-4 w-4" aria-hidden="true" />
        </motion.a>
      </div>
    </motion.section>
  );
}

export const HeroSearch = memo(HeroSearchComponent);
export default HeroSearch;
