import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind class names while resolving conflicts.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Returns the absolute site URL.
 */
export function siteUrl(path = ""): string {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000";

  return `${base}${path}`;
}

/**
 * Format a large number into a compact, human friendly string.
 * Example:
 * 2000000 -> "2M"
 * 1500 -> "1.5K"
 */
export function formatCompact(
  value: number,
  fractionDigits = 1
): string {
  if (value < 1000) return `${value}`;

  if (value < 1_000_000) {
    const v = value / 1000;
    return `${trimZero(v, fractionDigits)}K`;
  }

  const v = value / 1_000_000;
  return `${trimZero(v, fractionDigits)}M`;
}

function trimZero(
  value: number,
  fractionDigits: number
): string {
  const fixed = value.toFixed(fractionDigits);
  return fixed
    .replace(/\.0+$/, "")
    .replace(/(\.\d*?)0+$/, "$1");
}