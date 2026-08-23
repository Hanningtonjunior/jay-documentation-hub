import assert from "node:assert/strict";
import test from "node:test";

import {
  sanitizeBrowserDiagnostic,
  waitForBrowserAuthentication,
} from "./e2e-browser-auth.mjs";

function fakePage({ alerts, probes, urls }) {
  let index = 0;
  return {
    locator(selector) {
      assert.equal(selector, 'form [role="alert"]');
      return {
        async allTextContents() {
          return alerts[Math.min(index, alerts.length - 1)] || [];
        },
      };
    },
    async evaluate() {
      return probes[Math.min(index, probes.length - 1)];
    },
    url() {
      return urls[Math.min(index, urls.length - 1)];
    },
    async waitForTimeout() {
      index += 1;
    },
  };
}

test("empty alert live regions do not fail a successful cookie-backed sign-in", async () => {
  const result = await waitForBrowserAuthentication({
    page: fakePage({
      alerts: [["  "], [""]],
      probes: [
        { status: 200, authenticated: false, userId: null, networkError: false },
        { status: 200, authenticated: true, userId: "user-1", networkError: false },
      ],
      urls: [
        "https://jay-documentation-hub-staging.vercel.app/portal/login",
        "https://jay-documentation-hub-staging.vercel.app/portal",
      ],
    }),
    baseUrl: "https://jay-documentation-hub-staging.vercel.app",
    expectedUserId: "user-1",
    timeoutMs: 2_000,
    pollIntervalMs: 0,
  });

  assert.equal(result.serverReadableCookie, true);
  assert.equal(result.userIdMatches, true);
});

test("a non-empty form authentication error is surfaced", async () => {
  await assert.rejects(
    waitForBrowserAuthentication({
      page: fakePage({
        alerts: [["Invalid login credentials"]],
        probes: [{ status: 200, authenticated: false, userId: null, networkError: false }],
        urls: ["https://jay-documentation-hub-staging.vercel.app/portal/login"],
      }),
      baseUrl: "https://jay-documentation-hub-staging.vercel.app",
      expectedUserId: "user-1",
      timeoutMs: 100,
      pollIntervalMs: 0,
    }),
    /Invalid login credentials/,
  );
});

test("diagnostics redact credentials, email, tokens, and provider IDs", () => {
  const safe = sanitizeBrowserDiagnostic(
    "user@example.com password=secret sk_test_123 cs_test_456 eyJabc.def.ghi",
    ["user@example.com", "secret"],
  );

  assert.doesNotMatch(safe, /user@example\.com|secret|sk_test_123|cs_test_456|eyJabc/);
  assert.match(safe, /\[redacted\]/);
});

