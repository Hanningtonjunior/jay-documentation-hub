"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

import { navItems } from "@/lib/constants";
import NavLink from "./NavLink";

interface MobileNavProps {
  open: boolean;
  onClose: () => void;
}

export default function MobileNav({
  open,
  onClose,
}: MobileNavProps) {
  // Prevent body scrolling while menu is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}

          <motion.div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Drawer */}

          <motion.aside
            className="fixed right-0 top-0 z-50 flex h-screen w-[320px] max-w-[90vw] flex-col bg-white shadow-2xl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{
              type: "spring",
              stiffness: 320,
              damping: 30,
            }}
          >
            {/* Header */}

            <div className="flex items-center justify-between border-b p-5">

              <h2 className="text-lg font-bold">
                Menu
              </h2>

              <button
                onClick={onClose}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>

            </div>

            {/* Navigation */}

            <div className="flex-1 space-y-1 overflow-y-auto p-4">

              {navItems.map((item) => (
                <NavLink
                  key={item.href}
                  href={item.href}
                  mobile
                  onClick={onClose}
                >
                  {item.label}
                </NavLink>
              ))}

            </div>

            {/* Bottom Buttons */}

            <div className="border-t p-4 space-y-3">

              <Link
                href="/portal/login"
                onClick={onClose}
                className="
                  block
                  rounded-xl
                  border
                  border-slate-300
                  py-3
                  text-center
                  font-semibold
                  transition
                  hover:bg-slate-100
                "
              >
                Sign In
              </Link>

              <Link
                href="/consultation"
                onClick={onClose}
                className="
                  block
                  rounded-xl
                  bg-gradient-to-r
                  from-sky-600
                  to-blue-700
                  py-3
                  text-center
                  font-semibold
                  text-white
                  shadow-lg
                  transition
                  hover:opacity-95
                "
              >
                Get Started
              </Link>

            </div>

          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}