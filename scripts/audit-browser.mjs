import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseUrl = process.env.E2E_BASE_URL || "http://127.0.0.1:3000";
const executablePath = process.env.E2E_BROWSER_PATH || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const publicRoutes = [
  "/", "/services", "/flight-request", "/visa-assistance", "/consultation",
  "/flights/search", "/hotels", "/travel-advisor", "/about", "/contact", "/blog",
  "/portal/login", "/admin/login", "/admin/reset-password", "/privacy-policy",
  "/terms-of-service", "/cookie-policy", "/refund-policy",
  "/pricing", "/portal/reset-password",
  "/policies", "/policies/booking-ticketing", "/policies/pricing-taxes-service-fees",
  "/policies/payment", "/policies/cancellation-changes-refunds", "/policies/airline-supplier-terms",
  "/policies/baggage-ancillaries", "/policies/travel-documents-responsibility", "/policies/document-security-retention",
  "/policies/subscriptions-business-email", "/policies/privacy", "/policies/cookies", "/policies/terms",
  "/policies/complaints-support", "/policies/accessibility",
];

const browser = await chromium.launch({ executablePath, headless: true, args: ["--disable-gpu", "--no-first-run"] });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(`${page.url()}: ${error.message}`));

  for (const route of publicRoutes) {
    const response = await page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded", timeout: 120_000 });
    assert.ok(response && response.status() < 400, `${route} returned ${response?.status() || "no response"}`);
    await page.locator("body").waitFor({ state: "visible" });
    assert.equal(await page.locator('a[href="#"]').count(), 0, `${route} contains an inert link`);
  }

  await page.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  await expectHref(page.getByRole("link", { name: "Search Flights", exact: true }).first(), "/flights/search");

  await page.goto(`${baseUrl}/flights/search`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  assert.equal(await page.getByRole("button", { name: "Multi City" }).count(), 0, "Unimplemented multi-city control is visible");

  await page.goto(`${baseUrl}/contact`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  const whatsAppHref = await page.getByRole("link", { name: /WhatsApp/ }).getAttribute("href");
  assert.match(whatsAppHref || "", /^https:\/\/wa\.me\/\d+$/);

  await page.goto(`${baseUrl}/portal`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  assert.match(page.url(), /\/portal\/login/);
  await page.goto(`${baseUrl}/admin`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  assert.match(page.url(), /\/admin\/login/);
  await page.goto(`${baseUrl}/staff`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  assert.match(page.url(), /\/admin\/login/);
  await page.goto(`${baseUrl}/services`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  const serviceState = await page.locator("body").innerText();
  assert.ok(serviceState.includes("Contact the team") || serviceState.includes("Flights"), "Services page has neither published content nor its recoverable empty state");
  await page.goto(`${baseUrl}/start-my-trip`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  assert.match(page.url(), /\/portal\/login\?next=%2Fstart-my-trip|\/portal\/login\?next=\/start-my-trip/);

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mobile.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  await mobile.waitForFunction(() => document.readyState === "complete");
  await mobile.waitForTimeout(750);
  await mobile.getByRole("button", { name: "Open navigation menu" }).click();
  await mobile.getByRole("dialog", { name: "Mobile navigation" }).waitFor({ timeout: 60_000 });
  await mobile.getByRole("button", { name: "Close menu" }).click();
  await mobile.getByRole("dialog", { name: "Mobile navigation" }).waitFor({ state: "detached" });
  await mobile.waitForTimeout(50);
  assert.equal(await mobile.evaluate(() => document.activeElement?.getAttribute("aria-label")), "Open navigation menu");
  await mobile.close();

  assert.deepEqual(pageErrors, [], `Browser page errors:\n${pageErrors.join("\n")}`);
  console.log(`Browser audit passed: ${publicRoutes.length} public pages, auth redirects, desktop actions and mobile navigation.`);
} finally {
  await browser.close();
}

async function expectHref(locator, expected) {
  await locator.waitFor({ state: "visible" });
  assert.equal(await locator.getAttribute("href"), expected);
}
