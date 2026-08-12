import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

const sourceUrl = new URL("../lib/origin-policy.ts", import.meta.url);
const source = await readFile(sourceUrl, "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const policy = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

const baseRequest = {
  method: "POST",
  origin: "https://staging.example.com",
  requestUrl: "https://staging.example.com/api/flights/offers",
  fetchSite: "same-origin",
};

test("allows an explicitly configured staging origin", () => {
  const result = policy.validateOrigin(baseRequest, {
    NODE_ENV: "production",
    TRUSTED_ORIGINS: "https://staging.example.com",
  });
  assert.deepEqual(result, { allowed: true, reason: "allowed-origin" });
});

test("allows the canonical production origin", () => {
  const result = policy.validateOrigin({
    ...baseRequest,
    origin: "https://jaydocumentationhub.com",
    requestUrl: "https://jaydocumentationhub.com/api/flight-request",
  }, {
    NODE_ENV: "production",
    NEXT_PUBLIC_SITE_URL: "https://jaydocumentationhub.com",
  });
  assert.equal(result.allowed, true);
});

test("allows the exact platform-provided preview origin", () => {
  const result = policy.validateOrigin({
    ...baseRequest,
    origin: "https://jay-git-feature-team.vercel.app",
    requestUrl: "https://jay-git-feature-team.vercel.app/api/flights/offers",
  }, {
    NODE_ENV: "production",
    VERCEL: "1",
    VERCEL_URL: "jay-git-feature-team.vercel.app",
  });
  assert.equal(result.allowed, true);
});

test("allows the actual private-network application origin only in development", () => {
  const request = {
    ...baseRequest,
    origin: "http://192.168.1.20:4173",
    requestUrl: "http://192.168.1.20:4173/api/flights/offers",
  };
  assert.equal(policy.validateOrigin(request, { NODE_ENV: "development" }).allowed, true);
  assert.equal(policy.validateOrigin(request, { NODE_ENV: "production" }).allowed, false);
});

test("rejects an untrusted or forged origin", () => {
  const result = policy.validateOrigin({ ...baseRequest, origin: "https://attacker.example" }, {
    NODE_ENV: "production",
    NEXT_PUBLIC_SITE_URL: "https://jaydocumentationhub.com",
  });
  assert.deepEqual(result, { allowed: false, reason: "untrusted-origin" });
});

test("rejects cross-site fetch metadata even when the origin string is allowed", () => {
  const result = policy.validateOrigin({ ...baseRequest, fetchSite: "cross-site" }, {
    NODE_ENV: "production",
    TRUSTED_ORIGINS: "https://staging.example.com",
  });
  assert.deepEqual(result, { allowed: false, reason: "cross-site-request" });
});

test("rejects a missing origin for mutations", () => {
  const result = policy.validateOrigin({ ...baseRequest, origin: null }, { NODE_ENV: "production" });
  assert.deepEqual(result, { allowed: false, reason: "missing-origin" });
});

test("supports a missing origin for safe reads", () => {
  const result = policy.validateOrigin({ ...baseRequest, method: "GET", origin: null }, { NODE_ENV: "production" });
  assert.deepEqual(result, { allowed: true, reason: "safe-method-without-origin" });
});

test("ignores proxy headers unless the proxy is explicitly trusted", () => {
  const request = {
    ...baseRequest,
    origin: "https://forwarded.example.com",
    requestUrl: "http://internal:3000/api/flights/offers",
    forwardedHost: "forwarded.example.com",
    forwardedProto: "https",
  };
  assert.equal(policy.validateOrigin(request, { NODE_ENV: "development" }).allowed, false);
});
