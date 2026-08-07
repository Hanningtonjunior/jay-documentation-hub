"use client";

import { useEffect, useState } from "react";
import { Menu } from "lucide-react";

import { Logo } from "@/components/logo";

import DesktopNav from "./navigation/DesktopNav";
import HeaderButtons from "./navigation/HeaderButtons";
import MobileNav from "./navigation/MobileNav";

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 40);
    }

    onScroll();

    window.addEventListener("scroll", onScroll);

    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={`
          fixed
          top-0
          left-0
          right-0
          z-50
          transition-all
          duration-500

          ${
            scrolled
              ? "border-b border-white/20 bg-white/80 shadow-lg backdrop-blur-xl"
              : "bg-transparent"
          }
        `}
      >
        <div
          className={`
            mx-auto
            flex
            max-w-7xl
            items-center
            justify-between
            px-6
            transition-all
            duration-500

            ${scrolled ? "h-16" : "h-20"}
          `}
        >
          {/* Logo */}

          <Logo />

          {/* Desktop Navigation */}

          <DesktopNav />

          {/* Desktop Buttons */}

          <HeaderButtons />

          {/* Mobile Button */}

          <button
            onClick={() => setMobileOpen(true)}
            className="
              rounded-xl
              p-2
              transition
              hover:bg-white/20
              lg:hidden
            "
            aria-label="Open navigation menu"
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}

      <MobileNav
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />
    </>
  );
}