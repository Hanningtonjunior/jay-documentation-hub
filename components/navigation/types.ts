import type { LucideIcon } from "lucide-react";

/** Individual link inside a mega-menu column. */
export interface NavMegaLink {
  label: string;
  href: string;
  description?: string;
  icon?: LucideIcon;
  badge?: string;
}

/** A column group inside a mega-menu panel. */
export interface NavMegaColumn {
  heading: string;
  links: NavMegaLink[];
}

/** Optional featured callout card inside a mega-menu panel. */
export interface NavMegaFeatured {
  title: string;
  description: string;
  href: string;
  cta: string;
  gradient: string;
  icon: LucideIcon;
}

/** Top-level navigation item. */
export interface NavItem {
  id: string;
  label: string;
  href: string;
  /** If present, the item opens a mega-menu on hover / focus. */
  megaMenu?: {
    columns: NavMegaColumn[];
    featured?: NavMegaFeatured;
  };
  icon?: LucideIcon;
  /** Mobile-only: show nested items as an accordion. */
  mobileChildren?: NavMegaLink[];
}

/** CTA configuration for the navbar action buttons. */
export interface NavAction {
  id: string;
  label: string;
  href: string;
  icon?: LucideIcon;
  intent: "primary" | "secondary" | "ghost";
  /** Hide on screens narrower than this breakpoint. */
  hideBelow?: "sm" | "md" | "lg";
  ariaLabel?: string;
}
