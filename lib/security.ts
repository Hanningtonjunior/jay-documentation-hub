import { NextRequest } from "next/server";
import { validateOrigin } from "@/lib/origin-policy";

export function hasValidOrigin(request: NextRequest) {
  return validateOrigin({
    method: request.method,
    origin: request.headers.get("origin"),
    requestUrl: request.url,
    forwardedHost: request.headers.get("x-forwarded-host"),
    forwardedProto: request.headers.get("x-forwarded-proto"),
    fetchSite: request.headers.get("sec-fetch-site"),
  }, process.env).allowed;
}
