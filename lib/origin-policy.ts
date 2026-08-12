export type OriginPolicyEnvironment = Record<string, string | undefined>;

export type OriginRequest = {
  method: string;
  origin?: string | null;
  requestUrl: string;
  forwardedHost?: string | null;
  forwardedProto?: string | null;
  fetchSite?: string | null;
};

export type OriginDecision = {
  allowed: boolean;
  reason:
    | "allowed-origin"
    | "safe-method-without-origin"
    | "missing-origin"
    | "malformed-origin"
    | "cross-site-request"
    | "untrusted-origin";
};

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function normalizeExactOrigin(value: string | null | undefined) {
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

function deploymentOrigin(value: string | undefined) {
  if (!value?.trim()) return null;
  const candidate = value.includes("://") ? value : `https://${value}`;
  return normalizeExactOrigin(candidate);
}

function isDevelopmentHost(hostname: string) {
  return hostname === "localhost"
    || hostname === "127.0.0.1"
    || hostname === "[::1]"
    || hostname.startsWith("192.168.")
    || hostname.startsWith("10.")
    || /^172\.(1[6-9]|2\d|3[01])\./.test(hostname);
}

function forwardedOrigin(request: OriginRequest, environment: OriginPolicyEnvironment) {
  const trustProxy = environment.TRUST_PROXY_HEADERS === "true" || environment.VERCEL === "1";
  if (!trustProxy || !request.forwardedHost || !request.forwardedProto) return null;
  const host = request.forwardedHost.split(",", 1)[0]?.trim();
  const protocol = request.forwardedProto.split(",", 1)[0]?.trim().toLowerCase();
  if (!host || (protocol !== "http" && protocol !== "https")) return null;
  return normalizeExactOrigin(`${protocol}://${host}`);
}

export function configuredOrigins(
  environment: OriginPolicyEnvironment,
  request: OriginRequest,
) {
  const candidates = [
    environment.NEXT_PUBLIC_SITE_URL,
    ...(environment.TRUSTED_ORIGINS || "").split(","),
    deploymentOrigin(environment.VERCEL_URL),
    deploymentOrigin(environment.VERCEL_BRANCH_URL),
    deploymentOrigin(environment.VERCEL_PROJECT_PRODUCTION_URL),
  ];

  if (environment.NODE_ENV === "development") {
    try {
      const requestOrigin = new URL(request.requestUrl);
      if (isDevelopmentHost(requestOrigin.hostname)) candidates.push(requestOrigin.origin);
    } catch {
      // A malformed request URL cannot add an allowed origin.
    }

    const proxyOrigin = forwardedOrigin(request, environment);
    if (proxyOrigin) {
      try {
        if (isDevelopmentHost(new URL(proxyOrigin).hostname)) candidates.push(proxyOrigin);
      } catch {
        // Ignore malformed proxy metadata.
      }
    }
  }

  return new Set(
    candidates
      .map((candidate) => normalizeExactOrigin(candidate))
      .filter((origin): origin is string => Boolean(origin)),
  );
}

export function validateOrigin(
  request: OriginRequest,
  environment: OriginPolicyEnvironment,
): OriginDecision {
  const method = request.method.toUpperCase();
  const suppliedOrigin = request.origin?.trim();

  if (!suppliedOrigin) {
    return SAFE_METHODS.has(method)
      ? { allowed: true, reason: "safe-method-without-origin" }
      : { allowed: false, reason: "missing-origin" };
  }

  const origin = normalizeExactOrigin(suppliedOrigin);
  if (!origin) return { allowed: false, reason: "malformed-origin" };
  if (request.fetchSite?.toLowerCase() === "cross-site") {
    return { allowed: false, reason: "cross-site-request" };
  }

  return configuredOrigins(environment, request).has(origin)
    ? { allowed: true, reason: "allowed-origin" }
    : { allowed: false, reason: "untrusted-origin" };
}
