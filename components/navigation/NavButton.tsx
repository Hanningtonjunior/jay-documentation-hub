"use client";

import { memo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";

import type { NavAction } from "./types";
import { cn } from "@/lib/utils";

interface NavButtonProps {
  action: NavAction;
  scrolled: boolean;
  compact?: boolean;
}

const intentStyles: Record<NavAction["intent"], { base: string; scrolled: string }> = {
  primary: {
    base: "border border-white/25 bg-gradient-to-r from-brand-500 to-brand-700 text-white shadow-[0_8px_30px_-6px_rgba(21,92,245,0.6)] hover:shadow-[0_12px_36px_-4px_rgba(21,92,245,0.75)] hover:-translate-y-px active:translate-y-0 active:scale-[0.98]",
    scrolled:
      "border border-brand-700/20 bg-gradient-to-r from-brand-500 to-brand-700 text-white shadow-[0_8px_28px_-6px_rgba(21,92,245,0.5)] hover:shadow-[0_12px_34px_-4px_rgba(21,92,245,0.7)] hover:-translate-y-px active:translate-y-0 active:scale-[0.98]",
  },
  secondary: {
    base: "bg-white/15 text-white ring-1 ring-inset ring-white/30 backdrop-blur-sm hover:bg-white/25",
    scrolled:
      "bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200 hover:bg-brand-100 dark:bg-white/10 dark:text-white dark:ring-white/20 dark:hover:bg-white/20",
  },
  ghost: {
    base: "text-white/80 hover:text-white hover:bg-white/10",
    scrolled:
      "text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10",
  },
};

function NavButtonComponent({ action, scrolled, compact }: NavButtonProps) {
  const Icon = action.icon;
  const styles = intentStyles[action.intent];

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <Link
        href={action.href}
        aria-label={action.ariaLabel ?? action.label}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2",
          compact ? "px-3 py-2" : "px-4 py-2.5",
          scrolled ? styles.scrolled : styles.base,
          action.hideBelow === "sm" && "hidden sm:inline-flex",
          action.hideBelow === "md" && "hidden md:inline-flex",
          action.hideBelow === "lg" && "hidden lg:inline-flex",
        )}
      >
        {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
        <span className={cn(compact && "sr-only sm:not-sr-only")}>{action.label}</span>
      </Link>
    </motion.div>
  );
}

export const NavButton = memo(NavButtonComponent);
export default NavButton;
