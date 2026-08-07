"use client";

import { memo, useId } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight } from "lucide-react";

import type { NavItem } from "./types";
import { cn } from "@/lib/utils";

interface MegaMenuProps {
  item: NavItem;
  open: boolean;
  scrolled: boolean;
}

const overlay = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};

const panel = {
  hidden: { opacity: 0, y: -8, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const },
  },
  exit: {
    opacity: 0,
    y: -6,
    scale: 0.98,
    transition: { duration: 0.18, ease: "easeIn" as const },
  },
};

function MegaMenuComponent({ item, open, scrolled }: MegaMenuProps) {
  const mega = item.megaMenu;
  const id = useId();
  if (!mega) return null;

  const hasFeatured = !!mega.featured;

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Transparent overlay so pointer leave closes it */}
          <motion.div
            key={`${id}-overlay`}
            variants={overlay}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 top-16 z-40"
            aria-hidden="true"
          />

          <motion.div
            key={`${id}-panel`}
            role="menu"
            id={`mega-${item.id}`}
            aria-label={`${item.label} menu`}
            variants={panel}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={cn(
              "absolute left-1/2 top-full z-50 mt-2 w-[min(72rem,96vw)] -translate-x-1/2 rounded-2xl border p-6 shadow-[0_30px_80px_-20px_rgba(2,6,23,0.25)]",
              scrolled
                ? "border-slate-200/80 bg-white/95 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/95"
                : "border-white/20 bg-white/95 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/95",
            )}
          >
            <div
              className={cn(
                "grid gap-8",
                hasFeatured
                  ? `grid-cols-1 lg:grid-cols-${mega.columns.length + 1}`
                  : `grid-cols-1 sm:grid-cols-2 lg:grid-cols-${mega.columns.length}`,
              )}
              style={
                hasFeatured
                  ? { gridTemplateColumns: `repeat(${mega.columns.length}, 1fr) 1.1fr` }
                  : { gridTemplateColumns: `repeat(${mega.columns.length}, 1fr)` }
              }
            >
              {mega.columns.map((col) => (
                <div key={col.heading}>
                  <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                    {col.heading}
                  </h3>
                  <ul className="space-y-1" role="none">
                    {col.links.map((link) => {
                      const Icon = link.icon;
                      return (
                        <li key={link.href} role="none">
                          <Link
                            href={link.href}
                            role="menuitem"
                            className="group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-brand-50 dark:hover:bg-white/5"
                          >
                            {Icon && (
                              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-100 dark:bg-brand-900/40 dark:text-brand-300">
                                <Icon className="h-4 w-4" aria-hidden="true" />
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-slate-800 group-hover:text-brand-700 dark:text-slate-200 dark:group-hover:text-brand-300">
                                  {link.label}
                                </span>
                                {link.badge && (
                                  <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[0.625rem] font-bold uppercase text-brand-700 dark:bg-brand-800/50 dark:text-brand-200">
                                    {link.badge}
                                  </span>
                                )}
                              </div>
                              {link.description && (
                                <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                                  {link.description}
                                </p>
                              )}
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}

              {/* Featured callout */}
              {mega.featured && (
                <Link
                  href={mega.featured.href}
                  className={cn(
                    "group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br p-6 text-white transition-transform hover:-translate-y-0.5",
                    mega.featured.gradient,
                  )}
                >
                  <div>
                    <mega.featured.icon
                      className="mb-3 h-8 w-8 opacity-90"
                      aria-hidden="true"
                    />
                    <h3 className="text-lg font-bold leading-snug">
                      {mega.featured.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/85">
                      {mega.featured.description}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold transition-transform group-hover:translate-x-1">
                    {mega.featured.cta}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {/* Decorative */}
                  <div className="absolute -bottom-6 -right-6 h-28 w-28 rounded-full bg-white/10" aria-hidden="true" />
                  <div className="absolute -top-4 -right-4 h-16 w-16 rounded-full bg-white/10" aria-hidden="true" />
                </Link>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export const MegaMenu = memo(MegaMenuComponent);
export default MegaMenu;
