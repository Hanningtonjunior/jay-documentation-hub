"use client";

import { memo, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion, useMotionValueEvent, useScroll, useReducedMotion } from "framer-motion";
import { Menu } from "lucide-react";

import { DesktopMenu } from "./DesktopMenu";
import { MobileMenu } from "./MobileMenu";
import { NavButton } from "./NavButton";
import { NAV_ACTIONS } from "./nav.data";
import { cn } from "@/lib/utils";

const SCROLL_THRESHOLD = 40;

function NavbarComponent() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const solid = scrolled || pathname !== "/";
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > SCROLL_THRESHOLD);
  });

  const openMobile = useCallback(() => setMobileOpen(true), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  // Close mobile on escape key.
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, []);

  return (
    <>
      <motion.header
        initial={reduceMotion ? false : { y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-colors duration-500",
          solid
            ? "border-b border-slate-200/60 bg-white/80 shadow-[0_4px_30px_rgba(0,0,0,0.06)] backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/80 dark:shadow-[0_4px_30px_rgba(0,0,0,0.3)]"
            : "bg-transparent",
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:h-[4.25rem] sm:px-6 lg:px-8">
          {/* Logo */}
          <Link
            href="/"
            aria-label="Jay Documentation Hub — Home"
            className={cn(
              "group flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl border px-2 py-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 active:scale-[0.98]",
              solid
                ? "border-transparent bg-transparent"
                : "border-white/25 bg-slate-950/45 shadow-lg backdrop-blur-md hover:bg-slate-950/60",
            )}
          >
            <motion.div
              whileHover={reduceMotion ? undefined : { rotate: [0, -6, 6, -3, 0] }}
              transition={{ duration: 0.5 }}
              className="relative"
            >
              <Image
                src="/jay-logo.png"
                alt=""
                width={40}
                height={40}
                className="rounded-xl shadow-md transition-transform duration-300 group-hover:scale-105"
                priority
              />
              {/* Glow ring */}
              <span
                className={cn(
                  "absolute -inset-1 -z-10 rounded-xl opacity-0 blur-md transition-opacity duration-500 group-hover:opacity-100",
                  solid ? "bg-brand-400/30" : "bg-white/30",
                )}
                aria-hidden="true"
              />
            </motion.div>

            <div className="hidden min-[420px]:block">
              <span
                className={cn(
                  "block text-sm font-bold leading-tight tracking-tight transition-colors duration-300",
                  solid
                    ? "text-slate-900 dark:text-white"
                    : "text-white",
                )}
              >
                Jay Documentation Hub
              </span>
              <span
                className={cn(
                  "block text-[0.6rem] font-medium uppercase tracking-[0.14em] transition-colors duration-300",
                  solid
                    ? "text-slate-400 dark:text-slate-500"
                    : "text-white/60",
                )}
              >
                Document · Organize · Succeed
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <DesktopMenu scrolled={solid} />

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {/* Desktop action buttons */}
            <div className="hidden items-center gap-2 lg:flex">
              {NAV_ACTIONS.map((action) => (
                <NavButton key={action.id} action={action} scrolled={solid} />
              ))}
            </div>

            {/* Mobile CTA (just the primary) */}
            <div className="flex items-center gap-2 lg:hidden">
              {NAV_ACTIONS.filter((a) => a.intent === "primary").map((action) => (
                <NavButton
                  key={action.id}
                  action={action}
                  scrolled={solid}
                  compact
                />
              ))}
            </div>

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={openMobile}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 lg:hidden",
                solid
                  ? "border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-100 active:scale-95 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-white/10"
                  : "border border-white/30 bg-slate-950/55 text-white shadow-lg backdrop-blur-md hover:bg-slate-950/70 active:scale-95",
              )}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </motion.header>

      {/* Mobile Drawer */}
      <MobileMenu isOpen={mobileOpen} onClose={closeMobile} />
    </>
  );
}

export const Navbar = memo(NavbarComponent);
export default Navbar;
