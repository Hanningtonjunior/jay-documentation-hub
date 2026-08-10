import { NextRequest } from "next/server";

export function hasValidOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");

  // Browser mutation endpoints require an Origin. Provider webhooks are routed
  // separately and authenticate with their signed payload instead.
  if (!origin) return false;

  // Production URL
  const allowedOrigins = [
    process.env.NEXT_PUBLIC_SITE_URL,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ].filter(Boolean) as string[];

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

  return allowedOrigins.includes(origin);
}
