import assert from "node:assert/strict";

const providerIdentifierPatterns = [
  /\bcs_(?:test|live)_[A-Za-z0-9_]+\b/g,
  /\bpi_[A-Za-z0-9_]+\b/g,
  /\bord_[A-Za-z0-9_]+\b/g,
  /\boff_[A-Za-z0-9_]+\b/g,
  /\bduffel_(?:test|live)_[A-Za-z0-9_]+\b/g,
  /\b(?:sk|pk)_(?:test|live)_[A-Za-z0-9_]+\b/g,
  /\bwhsec_[A-Za-z0-9_]+\b/g,
  /\beyJ[A-Za-z0-9._-]+\b/g,
];

export function sanitizeBrowserDiagnostic(value, sensitiveValues = []) {
  let safe = String(value ?? "");

  for (const sensitiveValue of sensitiveValues) {
    if (typeof sensitiveValue !== "string" || sensitiveValue.length < 3) continue;
    safe = safe.replaceAll(sensitiveValue, "[redacted]");
  }

  for (const pattern of providerIdentifierPatterns) {
    safe = safe.replace(pattern, "[redacted-provider-id]");
  }

  safe = safe
    .replace(/(authorization|apikey|access_token|refresh_token|password)(["'\s:=]+)[^\s,"'}]+/gi, "$1$2[redacted]")
    .replace(/[\r\n\t]+/g, " ")
    .trim();

  return safe.slice(0, 1_000);
}

function safeRequestUrl(rawUrl, sensitiveValues) {
  try {
    const url = new URL(rawUrl);
    return sanitizeBrowserDiagnostic(`${url.origin}${url.pathname}`, sensitiveValues);
  } catch {
    return sanitizeBrowserDiagnostic(rawUrl, sensitiveValues);
  }
}

function boundedPush(target, value, limit = 100) {
  if (target.length < limit) target.push(value);
}

export function installBrowserDiagnostics(page, options = {}) {
  const sensitiveValues = options.sensitiveValues || [];
  const applicationOrigin = options.applicationOrigin || null;
  const diagnostics = {
    consoleErrors: [],
    consoleWarnings: [],
    pageErrors: [],
    requestFailures: [],
    errorResponses: [],
    authResponses: [],
  };

  page.on("console", (message) => {
    const type = message.type();
    if (type !== "error" && type !== "warning") return;
    boundedPush(
      type === "error" ? diagnostics.consoleErrors : diagnostics.consoleWarnings,
      sanitizeBrowserDiagnostic(message.text(), sensitiveValues),
    );
  });

  page.on("pageerror", (error) => {
    boundedPush(
      diagnostics.pageErrors,
      sanitizeBrowserDiagnostic(error?.message || error, sensitiveValues),
    );
  });

  page.on("requestfailed", (request) => {
    const rawUrl = request.url();
    let firstParty = false;
    try {
      firstParty = Boolean(applicationOrigin) && new URL(rawUrl).origin === applicationOrigin;
    } catch {
      // The sanitized raw value below remains useful when URL parsing fails.
    }
    boundedPush(diagnostics.requestFailures, {
      method: request.method(),
      resourceType: request.resourceType(),
      firstParty,
      url: safeRequestUrl(rawUrl, sensitiveValues),
      error: sanitizeBrowserDiagnostic(
        request.failure()?.errorText || "request failed",
        sensitiveValues,
      ),
    });
  });

  page.on("response", (response) => {
    const request = response.request();
    const rawUrl = response.url();
    let pathname = "";
    let firstParty = false;
    try {
      const url = new URL(rawUrl);
      pathname = url.pathname;
      firstParty = Boolean(applicationOrigin) && url.origin === applicationOrigin;
    } catch {
      // Retain a sanitized URL even for an unusual response URL.
    }

    const entry = {
      method: request.method(),
      resourceType: request.resourceType(),
      firstParty,
      status: response.status(),
      url: safeRequestUrl(rawUrl, sensitiveValues),
    };

    if (pathname === "/api/auth/me") boundedPush(diagnostics.authResponses, entry);
    if (response.status() >= 400) boundedPush(diagnostics.errorResponses, entry);
  });

  return diagnostics;
}

async function browserAuthProbe(page) {
  return page.evaluate(async () => {
    try {
      const response = await fetch("/api/auth/me", {
        cache: "no-store",
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      });
      const body = await response.json().catch(() => null);
      return {
        status: response.status,
        authenticated: body?.authenticated === true,
        userId: typeof body?.user?.id === "string" ? body.user.id : null,
        networkError: false,
      };
    } catch {
      return {
        status: 0,
        authenticated: false,
        userId: null,
        networkError: true,
      };
    }
  });
}

export async function waitForBrowserAuthentication({
  page,
  baseUrl,
  expectedUserId,
  timeoutMs = 90_000,
  pollIntervalMs = 500,
}) {
  const expectedOrigin = new URL(baseUrl).origin;
  const deadline = Date.now() + timeoutMs;
  let lastProbe = {
    status: 0,
    authenticated: false,
    userId: null,
    networkError: false,
  };
  let lastPathname = new URL(page.url()).pathname;

  while (Date.now() < deadline) {
    const alertMessages = await page
      .locator('form [role="alert"]')
      .allTextContents()
      .catch(() => []);
    const authenticationError = alertMessages
      .map((message) => message.trim())
      .find(Boolean);
    if (authenticationError) {
      throw new Error(`Portal sign-in failed: ${authenticationError}`);
    }

    lastProbe = await browserAuthProbe(page);
    const current = new URL(page.url());
    lastPathname = current.pathname;
    const portalReached =
      current.origin === expectedOrigin && current.pathname === "/portal";
    const expectedSession =
      lastProbe.authenticated && lastProbe.userId === expectedUserId;

    if (portalReached && expectedSession) {
      return {
        authenticated: true,
        serverReadableCookie: true,
        userIdMatches: true,
        authStatus: lastProbe.status,
        pathname: current.pathname,
      };
    }

    await page.waitForTimeout(pollIntervalMs);
  }

  assert.fail(
    `Portal sign-in did not establish the expected server-readable session within ${timeoutMs}ms ` +
      `(auth status ${lastProbe.status}, authenticated ${lastProbe.authenticated}, ` +
      `user match ${lastProbe.userId === expectedUserId}, pathname ${lastPathname}, ` +
      `network error ${lastProbe.networkError}).`,
  );
}
