"use client";

import { navItems } from "@/lib/constants";
import NavLink from "./NavLink";

export default function DesktopNav() {
  return (
    <nav
      className="hidden items-center gap-8 lg:flex"
      aria-label="Main navigation"
    >
      {navItems.map((item) => (
        <NavLink
          key={item.href}
          href={item.href}
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}