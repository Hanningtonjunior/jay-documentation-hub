"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface NavLinkProps {
  href: string;
  children: React.ReactNode;
  mobile?: boolean;
  onClick?: () => void;
}

export default function NavLink({
  href,
  children,
  mobile = false,
  onClick,
}: NavLinkProps) {
  const pathname = usePathname();

  const active =
    pathname === href ||
    (href !== "/" && pathname.startsWith(href));

  // ---------- Mobile ----------
  if (mobile) {
    return (
      <Link
        href={href}
        onClick={onClick}
        className={cn(
          "block rounded-xl px-4 py-3 text-base font-medium transition-all duration-300",
          active
            ? "bg-sky-600 text-white"
            : "text-slate-700 hover:bg-slate-100"
        )}
      >
        {children}
      </Link>
    );
  }

  // ---------- Desktop ----------
  return (
    <Link
      href={href}
      className="relative px-1 py-2 text-sm font-medium transition-colors duration-300"
    >
      <span
        className={cn(
          active
            ? "text-sky-600"
            : "text-slate-700 hover:text-sky-600"
        )}
      >
        {children}
      </span>

      {active && (
        <motion.div
          layoutId="navbar-active"
          className="absolute -bottom-[6px] left-0 right-0 h-[3px] rounded-full bg-sky-600"
          transition={{
            type: "spring",
            stiffness: 380,
            damping: 30,
          }}
        />
      )}
    </Link>
  );
}
