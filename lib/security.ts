import { NextRequest } from "next/server";

function normalizedOrigin(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

function configuredOrigins() {
  return new Set(
    [process.env.NEXT_PUBLIC_SITE_URL, ...(process.env.TRUSTED_ORIGINS || "").split(","), "http://localhost:3000", "http://127.0.0.1:3000"]
      .map(normalizedOrigin)
      .filter((origin): origin is string => Boolean(origin))
  );
}

export function hasValidOrigin(request: NextRequest) {
  const origin = normalizedOrigin(request.headers.get("origin") || undefined);

  // Browser mutation endpoints require an Origin. Provider webhooks are routed
  // separately and authenticate with their signed payload instead.
  if (!origin) return false;

  // Allow local network IPs during development
  if (process.env.NODE_ENV === "development") {
    if (
      origin.startsWith("http://192.168.") ||
      origin.startsWith("http://10.") ||
      origin.startsWith("http://172.")
    ) {
      return true;
    }
  }

  return configuredOrigins().has(origin);
}
