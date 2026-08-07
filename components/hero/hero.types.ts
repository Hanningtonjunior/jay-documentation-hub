import type { LucideIcon } from "lucide-react";

/**
 * Supported Hero variants. Each variant only swaps content, the layout is shared.
 */
export type HeroVariant =
  | "home"
  | "flights"
  | "hotels"
  | "visa"
  | "advisor"
  | "contact";

export interface HeroCta {
  label: string;
  href: string;
  /** Visual emphasis of the button. */
  intent: "primary" | "secondary" | "ghost";
  icon?: LucideIcon;
}

export interface TrustBadge {
  id: string;
  /** Numeric value used by the animated counter. */
  value: number;
  /** Suffix appended after the formatted value, e.g. "+", "%". */
  suffix?: string;
  /** Prefix shown before the value, e.g. "★★★★★". */
  prefix?: string;
  label: string;
  /** When true the value is rendered as a fixed decimal (ratings). */
  decimals?: number;
  /** When false the counter is skipped (purely textual badge). */
  animate?: boolean;
  icon?: LucideIcon;
}

export interface HeroStat {
  id: string;
  value: number;
  suffix?: string;
  decimals?: number;
  label: string;
  icon: LucideIcon;
}

export interface FloatingCard {
  id: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  /** Tailwind positioning classes (absolute). */
  position: string;
  /** Animation delay in seconds. */
  delay: number;
  accent: string;
}

export type SearchTabId = "flights" | "hotels" | "visa" | "packages";

export interface SearchTab {
  id: SearchTabId;
  label: string;
  icon: LucideIcon;
}

export interface FlightNode {
  id: string;
  city: string;
  /** Normalized 0-100 coordinates inside the SVG viewbox. */
  x: number;
  y: number;
}

export interface HeroContentConfig {
  eyebrow: string;
  /** Primary headline rendered as a single emphasized line. */
  headline: string;
  /** Words rendered as the animated secondary line (chips). */
  secondaryLines: string[];
  description: string;
  ctas: HeroCta[];
}

export interface HeroProps {
  variant?: HeroVariant;
  /** Optional background image override. */
  backgroundImage?: string;
  /** Optional background video override (mp4/webm). */
  backgroundVideo?: string;
  /** Toggle the floating search widget. */
  showSearch?: boolean;
  /** Toggle the floating glass cards. */
  showCards?: boolean;
  /** Toggle the animated flight path overlay. */
  showFlightPath?: boolean;
  /** Toggle the stats strip. */
  showStats?: boolean;
  className?: string;
}
