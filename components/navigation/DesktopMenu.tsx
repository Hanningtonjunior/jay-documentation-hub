"use client";

import { memo, useCallback, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

import { MegaMenu } from "./MegaMenu";
import { NAV_ITEMS } from "./nav.data";
import { cn } from "@/lib/utils";

interface DesktopMenuProps {
  scrolled: boolean;
}

function DesktopMenuComponent({ scrolled }: DesktopMenuProps) {
  const pathname = usePathname();
  const [openId, setOpenId] = useState<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const open = useCallback((id: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpenId(id);
  }, []);

  const scheduleClose = useCallback(() => {
    closeTimer.current = setTimeout(() => setOpenId(null), 150);
  }, []);

  const cancelClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  return (
    <nav aria-label="Main navigation" className="hidden lg:block">
      <ul className="flex items-center gap-1" role="menubar">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const hasMega = !!item.megaMenu;
          const isOpen = openId === item.id;

          return (
            <li
              key={item.id}
              role="none"
              className="relative"
              onMouseEnter={() => hasMega && open(item.id)}
              onMouseLeave={scheduleClose}
            >
              <Link
                href={item.href}
                role="menuitem"
                aria-haspopup={hasMega ? "true" : undefined}
                aria-expanded={hasMega ? isOpen : undefined}
                aria-controls={hasMega ? `mega-${item.id}` : undefined}
                onFocus={() => hasMega && open(item.id)}
                onBlur={scheduleClose}
                className={cn(
                  "group relative flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400",
                  scrolled
                    ? isActive
                      ? "text-brand-700 dark:text-brand-300"
                      : "text-slate-700 hover:text-brand-700 dark:text-slate-300 dark:hover:text-brand-300"
                    : isActive
                      ? "text-white"
                      : "text-white/80 hover:text-white",
                )}
              >
                {item.label}
                {hasMega && (
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 transition-transform duration-200",
                      isOpen && "rotate-180",
                    )}
                    aria-hidden="true"
                  />
                )}

                {/* Active indicator */}
                {isActive && (
                  <motion.span
                    layoutId="nav-active"
                    className={cn(
                      "absolute inset-x-2 -bottom-1 h-[2.5px] rounded-full",
                      scrolled
                        ? "bg-brand-600 dark:bg-brand-400"
                        : "bg-white",
                    )}
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </Link>

              {/* Mega menu */}
              {hasMega && (
                <div
                  onMouseEnter={cancelClose}
                  onMouseLeave={scheduleClose}
                >
                  <MegaMenu item={item} open={isOpen} scrolled={scrolled} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export const DesktopMenu = memo(DesktopMenuComponent);
export default DesktopMenu;
