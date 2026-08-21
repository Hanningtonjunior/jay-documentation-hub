"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronDown, ArrowRight } from "lucide-react";

import { NavButton } from "./NavButton";
import { NAV_ITEMS, NAV_ACTIONS } from "./nav.data";
import { cn } from "@/lib/utils";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

const backdrop = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.25 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};

const drawer = {
  hidden: { x: "100%" },
  visible: { x: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const } },
  exit: { x: "100%", transition: { duration: 0.25, ease: [0.55, 0, 1, 0.45] as const } },
};

function MobileMenuComponent({ isOpen, onClose }: MobileMenuProps) {
  const pathname = usePathname();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  // Close on route change.
  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Prevent body scroll while open.
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusTimer = window.setTimeout(() => drawerRef.current?.querySelector<HTMLElement>(focusableSelector)?.focus(), 0);
    function containFocus(event: KeyboardEvent) {
      if (event.key === "Escape") { event.preventDefault(); onClose(); return; }
      const drawer = drawerRef.current;
      if (event.key !== "Tab" || !drawer) return;
      const controls = Array.from(drawer.querySelectorAll<HTMLElement>(focusableSelector));
      if (!controls.length) return;
      const first = controls[0];
      const last = controls.at(-1)!;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", containFocus);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", containFocus);
      window.setTimeout(() => {
        const trigger = document.querySelector<HTMLElement>('button[aria-label="Open navigation menu"]');
        (trigger || (previouslyFocused?.isConnected && previouslyFocused !== document.body ? previouslyFocused : null))?.focus();
      }, 0);
    };
  }, [isOpen, onClose]);

  const toggle = useCallback(
    (id: string) => setExpandedId((prev) => (prev === id ? null : id)),
    [],
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            ref={drawerRef}
            key="mobile-backdrop"
            variants={backdrop}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm lg:hidden"
            aria-hidden="true"
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.div
            key="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            variants={drawer}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col bg-white shadow-2xl dark:bg-slate-900 lg:hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-white/10">
              <Link
                href="/"
                onClick={onClose}
                className="flex items-center gap-2.5"
                aria-label="Jay Documentation Hub home"
              >
                <Image
                  src="/jay-logo.png"
                  alt="Jay Documentation Hub"
                  width={36}
                  height={36}
                  className="rounded-lg"
                />
                <div>
                  <span className="block text-sm font-bold text-slate-900 dark:text-white">
                    Jay Documentation Hub
                  </span>
                  <span className="block text-[0.6rem] uppercase tracking-[0.14em] text-slate-400">
                    Document · Organize · Succeed
                  </span>
                </div>
              </Link>
              <button
                autoFocus
                type="button"
                onClick={onClose}
                aria-label="Close menu"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
              <ul className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const isActive =
                    pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const hasChildren = !!item.mobileChildren?.length;
                  const isExpanded = expandedId === item.id;
                  const Icon = item.icon;

                  return (
                    <li key={item.id}>
                      {hasChildren ? (
                        <>
                          <button
                            type="button"
                            onClick={() => toggle(item.id)}
                            aria-expanded={isExpanded}
                            className={cn(
                              "flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400",
                              isActive
                                ? "bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300"
                                : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5",
                            )}
                          >
                            <span className="flex items-center gap-3">
                              {Icon && (
                                <Icon
                                  className="h-4.5 w-4.5 text-brand-500 dark:text-brand-400"
                                  aria-hidden="true"
                                />
                              )}
                              {item.label}
                            </span>
                            <ChevronDown
                              className={cn(
                                "h-4 w-4 text-slate-400 transition-transform duration-200",
                                isExpanded && "rotate-180",
                              )}
                              aria-hidden="true"
                            />
                          </button>

                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.ul
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] as const }}
                                className="overflow-hidden pl-10"
                              >
                                {item.mobileChildren?.map((child) => {
                                  const ChildIcon = child.icon;
                                  return (
                                    <li key={child.href}>
                                      <Link
                                        href={child.href}
                                        onClick={onClose}
                                        className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition-colors hover:bg-brand-50 hover:text-brand-700 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-brand-300"
                                      >
                                        {ChildIcon && (
                                          <ChildIcon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                                        )}
                                        {child.label}
                                      </Link>
                                    </li>
                                  );
                                })}
                                <li>
                                  <Link
                                    href={item.href}
                                    onClick={onClose}
                                    className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-brand-600 transition-colors hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-white/5"
                                  >
                                    View all
                                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                  </Link>
                                </li>
                              </motion.ul>
                            )}
                          </AnimatePresence>
                        </>
                      ) : (
                        <Link
                          href={item.href}
                          onClick={onClose}
                          className={cn(
                            "flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400",
                            isActive
                              ? "bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300"
                              : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5",
                          )}
                        >
                          {Icon && (
                            <Icon
                              className="h-4.5 w-4.5 text-brand-500 dark:text-brand-400"
                              aria-hidden="true"
                            />
                          )}
                          {item.label}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Footer actions */}
            <div className="border-t border-slate-100 px-4 py-4 dark:border-white/10">
              <div className="flex flex-col gap-2">
                {NAV_ACTIONS.map((action) => (
                  <NavButton
                    key={action.id}
                    action={{ ...action, hideBelow: undefined }}
                    scrolled={true}
                    compact={false}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export const MobileMenu = memo(MobileMenuComponent);
export default MobileMenu;
