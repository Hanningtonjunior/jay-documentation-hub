import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const root = path.resolve(import.meta.dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function loadTypeScriptModule(relativePath, requireOverrides = {}) {
  const filename = path.join(root, relativePath);
  const source = fs.readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    fileName: filename,
    compilerOptions: {
      esModuleInterop: true,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const moduleRecord = { exports: {} };
  const localRequire = (specifier) => {
    if (specifier === "server-only") return {};
    if (specifier === "node:crypto") return { createHash };
    if (specifier in requireOverrides) return requireOverrides[specifier];
    throw new Error(`Unexpected test import: ${specifier}`);
  };
  const execute = new Function(
    "require",
    "module",
    "exports",
    `${output}\n//# sourceURL=${filename.replaceAll("\\", "/")}`,
  );
  execute(localRequire, moduleRecord, moduleRecord.exports);
  return moduleRecord.exports;
}

function listSourceFiles(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if ([".next", "node_modules"].includes(entry.name)) continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...listSourceFiles(fullPath));
    else if (/\.(?:ts|tsx|js|mjs)$/.test(entry.name)) files.push(fullPath);
  }
  return files;
}

function mockResponse(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      ...headers,
    },
  });
}

const rawMailModule = loadTypeScriptModule("lib/jay-mail.ts");
assert.equal(rawMailModule.JAY_MAIL_REQUIRED_PERMISSION, "mail.send");
assert.deepEqual(rawMailModule.JAY_MAIL_CAPABILITIES, {
  clientIdempotency: true,
  replyTo: true,
  templateSend: true,
});

const baseRequest = {
  templateId: 101,
  to: "customer@example.test",
  variables: {
    customerName: "Ada",
    requestId: "request-1",
  },
  idempotencyKey: "consultation:request-1:requested",
  replyTo: "support@example.test",
};

let capturedRequest;
const successClient = rawMailModule.createJayMailClient({
  apiUrl: "https://mail.example.test/base-path",
  apiKey: "jay_test_secret",
  timeoutMs: 1_000,
  fetchImpl: async (url, init) => {
    capturedRequest = { url: String(url), init };
    return mockResponse(200, {
      success: true,
      messageId: "mock-message",
      provider: "mock",
      idempotency: { replayed: true },
    });
  },
});

const replayResult = await successClient.send(baseRequest);
assert.deepEqual(replayResult, {
  ok: true,
  state: "sent",
  status: 200,
  messageId: "mock-message",
  provider: "mock",
  replayed: true,
  retryable: false,
  idempotencyApplied: true,
  replyToApplied: true,
});
assert.equal(capturedRequest.url, "https://mail.example.test/api/mail/send");
assert.equal(capturedRequest.init.method, "POST");
assert.equal(capturedRequest.init.headers.Authorization, "Bearer jay_test_secret");
const sentBody = JSON.parse(capturedRequest.init.body);
assert.deepEqual(sentBody, baseRequest);
for (const forbiddenField of ["subject", "html", "text", "from"]) {
  assert.equal(forbiddenField in sentBody, false);
}

async function resultFor(status, body, headers) {
  const client = rawMailModule.createJayMailClient({
    apiUrl: "https://mail.example.test",
    apiKey: "jay_test_secret",
    fetchImpl: async () => mockResponse(status, body, headers),
  });
  return client.send(baseRequest);
}

assert.deepEqual(
  await resultFor(
    202,
    { success: false, code: "IDEMPOTENCY_IN_PROGRESS" },
    { "retry-after": "1" },
  ),
  {
    ok: true,
    state: "in_progress",
    code: "idempotency_in_progress",
    status: 202,
    retryAfter: "1",
    retryable: true,
    idempotencyApplied: true,
    replyToApplied: true,
  },
);

assert.equal(
  (await resultFor(409, { success: false, code: "IDEMPOTENCY_CONFLICT" })).code,
  "idempotency_conflict",
);
const ambiguousResult = await resultFor(409, {
  success: false,
  code: "DELIVERY_OUTCOME_AMBIGUOUS",
});
assert.equal(ambiguousResult.code, "delivery_outcome_ambiguous");
assert.equal(ambiguousResult.state, "reconciliation_required");
assert.equal(ambiguousResult.retryable, false);

const quotaResult = await resultFor(403, {
  success: false,
  code: "SEND_QUOTA_EXCEEDED",
  error: "internal quota details must not be propagated",
});
assert.equal(quotaResult.code, "quota_exceeded");
assert.equal(JSON.stringify(quotaResult).includes("internal quota"), false);

const rateResult = await resultFor(
  429,
  { success: false, code: "RATE_LIMIT_EXCEEDED" },
  { "retry-after": "17" },
);
assert.equal(rateResult.code, "rate_limited");
assert.equal(rateResult.retryAfter, "17");
assert.equal(rateResult.retryable, true);

const missingTemplateResult = await resultFor(404, {
  success: false,
  code: "TEMPLATE_NOT_FOUND",
});
assert.equal(missingTemplateResult.code, "template_not_found");

const timeoutClient = rawMailModule.createJayMailClient({
  apiUrl: "https://mail.example.test",
  apiKey: "jay_test_secret",
  timeoutMs: 100,
  fetchImpl: async (_url, init) => new Promise((_resolve, reject) => {
    init.signal.addEventListener("abort", () => {
      const error = new Error("aborted");
      error.name = "AbortError";
      reject(error);
    });
  }),
});
assert.equal((await timeoutClient.send(baseRequest)).code, "timeout");

const templateModule = loadTypeScriptModule("lib/jay-mail-templates.ts");
const environmentModule = loadTypeScriptModule("lib/jay-mail-environment.ts");
const correctProject = environmentModule.JAY_MAIL_STAGING_PROJECT_REF;
const stagingServiceEnvironment = {
  DATABASE_URL: `postgresql://postgres.${correctProject}:secret@aws-0-region.pooler.supabase.com:6543/postgres`,
  NEXT_PUBLIC_SUPABASE_URL: `https://${correctProject}.supabase.co`,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon-key",
  SUPABASE_SERVICE_ROLE_KEY: "test-service-key",
};
assert.deepEqual(
  environmentModule.validateJayMailStagingServiceEnvironment(stagingServiceEnvironment),
  { ready: true, missing: [], errors: [], projectRef: correctProject },
);
const retiredEnvironment = {
  ...stagingServiceEnvironment,
  DATABASE_URL: `postgresql://postgres.${environmentModule.JAY_MAIL_RETIRED_PROJECT_REF}:secret@aws-0-region.pooler.supabase.com:6543/postgres`,
  NEXT_PUBLIC_SUPABASE_URL: `https://${environmentModule.JAY_MAIL_RETIRED_PROJECT_REF}.supabase.co`,
};
assert.equal(environmentModule.validateJayMailStagingServiceEnvironment(retiredEnvironment).ready, false);
assert.match(
  environmentModule.validateJayMailStagingServiceEnvironment(retiredEnvironment).errors.join(" "),
  /retired Jay Mail project/,
);
assert.equal(environmentModule.validateHubJayMailEnvironment({}).ready, false);
const completeHubEnvironment = {
  JAY_MAIL_API_URL: environmentModule.JAY_MAIL_STAGING_API_URL,
  JAY_MAIL_API_KEY: "test-key",
};
for (const [environmentVariable, templateId] of Object.entries(
  environmentModule.JAY_MAIL_STAGING_TEMPLATE_IDS,
)) {
  completeHubEnvironment[environmentVariable] = templateId;
}
assert.equal(environmentModule.validateHubJayMailStagingEnvironment(completeHubEnvironment).ready, true);
assert.equal(environmentModule.validateHubJayMailStagingEnvironment({
  ...completeHubEnvironment,
  JAY_MAIL_TEMPLATE_SERVICE_REQUESTED: "",
}).ready, false);
assert.equal(environmentModule.validateHubJayMailStagingEnvironment({
  ...completeHubEnvironment,
  JAY_MAIL_TEMPLATE_FLIGHT_BOOKED: "7",
  JAY_MAIL_TEMPLATE_PAYMENT_RECEIVED: "8",
}).ready, false);
const templateEnvironment = {};
for (const [index, environmentVariable] of Object.values(
  templateModule.JAY_MAIL_TEMPLATE_ENV,
).entries()) {
  templateEnvironment[environmentVariable] = String(101 + index);
}
assert.equal(
  templateModule.resolveJayMailTemplate("consultation.requested", templateEnvironment).templateId,
  101,
);
assert.equal(
  templateModule.resolveJayMailTemplate("flight.requested", {}).code,
  "template_not_configured",
);
assert.equal(
  templateModule.resolveJayMailTemplate("flight.requested", {
    JAY_MAIL_TEMPLATE_FLIGHT_REQUESTED: "not-a-number",
  }).code,
  "invalid_template_configuration",
);

const originalEnvironment = {};
for (const environmentVariable of Object.values(templateModule.JAY_MAIL_TEMPLATE_ENV)) {
  originalEnvironment[environmentVariable] = process.env[environmentVariable];
  process.env[environmentVariable] = templateEnvironment[environmentVariable];
}
const originalReplyTo = process.env.JAY_MAIL_SUPPORT_REPLY_TO;
process.env.JAY_MAIL_SUPPORT_REPLY_TO = "support@example.test";

let mockedResult = {
  ok: true,
  state: "sent",
  status: 200,
  messageId: "event-message",
  provider: "mock",
  replayed: false,
  retryable: false,
  idempotencyApplied: true,
  replyToApplied: true,
};
const capturedMessages = [];
const eventModule = loadTypeScriptModule("lib/jay-mail-events.ts", {
  "@/lib/jay-mail": {
    JAY_MAIL_CAPABILITIES: rawMailModule.JAY_MAIL_CAPABILITIES,
    sendJayMail: async (message) => {
      capturedMessages.push(message);
      return mockedResult;
    },
  },
  "@/lib/jay-mail-templates": templateModule,
});

try {
  const consultationId = "28a22e23-5839-4995-b9bf-5806ba5fb3ae";
  const consultationKey = eventModule.jayMailIdempotency.consultationRequested(consultationId);
  const consultationResult = await eventModule.sendJayMailEvent({
    event: "consultation.requested",
    to: "customer@example.test",
    variables: {
      customerName: "Ada",
      requestId: consultationId,
      topic: "Visa planning",
      preferredDate: "2026-08-20",
    },
    idempotencyKey: consultationKey,
  });
  assert.equal(consultationResult.ok, true);
  assert.equal(consultationResult.templateId, 101);
  assert.equal(capturedMessages[0].templateId, 101);
  assert.equal(capturedMessages[0].idempotencyKey, `consultation:${consultationId}:requested`);
  assert.equal(capturedMessages[0].replyTo, "support@example.test");
  assert.equal(capturedMessages[0].variables.requestId, consultationId);

  const documentId = "d90b401d-e18a-49c5-98c9-28057c5e1de0";
  await eventModule.sendJayMailEvent({
    event: "document.uploaded",
    to: "customer@example.test",
    variables: {
      documentType: "Passport",
      documentId,
    },
    idempotencyKey: eventModule.jayMailIdempotency.documentUploaded(documentId),
  });
  assert.equal(capturedMessages[1].idempotencyKey, `document:${documentId}:uploaded`);
  assert.equal(capturedMessages[1].replyTo, undefined);

  const paymentReference = "pi_123456";
  assert.equal(
    eventModule.jayMailIdempotency.paymentReceived(paymentReference),
    eventModule.jayMailIdempotency.paymentReceived(paymentReference),
  );
  assert.equal(
    eventModule.jayMailIdempotency.paymentReceived(paymentReference),
    "payment:pi_123456:received",
  );
  assert.equal(
    eventModule.jayMailIdempotency.flightBooked("ord_123"),
    eventModule.jayMailIdempotency.flightBooked("ord_123"),
  );
  assert.equal(
    eventModule.jayMailIdempotency.visaApplicationCreated("application-1"),
    "visa-application:application-1:created",
  );

  const originalConsoleError = console.error;
  const originalConsoleWarn = console.warn;
  const errors = [];
  const warnings = [];
  console.error = (...values) => errors.push(values);
  console.warn = (...values) => warnings.push(values);

  try {
    mockedResult = {
      ok: false,
      state: "failed",
      code: "idempotency_conflict",
      status: 409,
      retryable: false,
      idempotencyApplied: true,
      replyToApplied: true,
    };
    await eventModule.sendJayMailEvent({
      event: "consultation.requested",
      to: "customer@example.test",
      variables: {
        customerName: "Ada",
        requestId: consultationId,
        topic: "Visa planning",
        preferredDate: "2026-08-20",
      },
      idempotencyKey: consultationKey,
    });
    assert.match(JSON.stringify(errors), /integration defect/);

    errors.length = 0;
    mockedResult = {
      ok: false,
      state: "reconciliation_required",
      code: "delivery_outcome_ambiguous",
      status: 409,
      retryable: false,
      idempotencyApplied: true,
      replyToApplied: true,
    };
    await eventModule.sendJayMailEvent({
      event: "consultation.requested",
      to: "customer@example.test",
      variables: {
        customerName: "Ada",
        requestId: consultationId,
        topic: "Visa planning",
        preferredDate: "2026-08-20",
      },
      idempotencyKey: consultationKey,
    });
    assert.match(JSON.stringify(errors), /reconciliation/);

    mockedResult = {
      ok: true,
      state: "in_progress",
      code: "idempotency_in_progress",
      status: 202,
      retryAfter: "1",
      retryable: true,
      idempotencyApplied: true,
      replyToApplied: true,
    };
    const inProgress = await eventModule.sendJayMailEvent({
      event: "consultation.requested",
      to: "customer@example.test",
      variables: {
        customerName: "Ada",
        requestId: consultationId,
        topic: "Visa planning",
        preferredDate: "2026-08-20",
      },
      idempotencyKey: consultationKey,
    });
    assert.equal(inProgress.ok, true);
    assert.equal(inProgress.accepted, true);
    assert.match(JSON.stringify(warnings), /still being processed/);

    delete process.env.JAY_MAIL_TEMPLATE_DOCUMENT_UPLOADED;
    const sendsBeforeMissingTemplate = capturedMessages.length;
    const skipped = await eventModule.sendJayMailEvent({
      event: "document.uploaded",
      to: "customer@example.test",
      variables: { documentType: "Passport", documentId },
      idempotencyKey: eventModule.jayMailIdempotency.documentUploaded(documentId),
    });
    assert.equal(skipped.ok, false);
    assert.equal(skipped.deliveries[0].result.code, "template_not_configured");
    assert.equal(capturedMessages.length, sendsBeforeMissingTemplate);
  } finally {
    console.error = originalConsoleError;
    console.warn = originalConsoleWarn;
  }
} finally {
  for (const [environmentVariable, originalValue] of Object.entries(originalEnvironment)) {
    if (originalValue === undefined) delete process.env[environmentVariable];
    else process.env[environmentVariable] = originalValue;
  }
  if (originalReplyTo === undefined) delete process.env.JAY_MAIL_SUPPORT_REPLY_TO;
  else process.env.JAY_MAIL_SUPPORT_REPLY_TO = originalReplyTo;
}

const sourceFiles = listSourceFiles(root);
const productionSourceFiles = sourceFiles.filter(
  (file) => !file.includes(`${path.sep}scripts${path.sep}`),
);
const productionSources = productionSourceFiles.map((file) => ({
  file,
  source: fs.readFileSync(file, "utf8"),
}));
const browserSecretReferences = productionSources.filter(({ source }) =>
  source.includes("NEXT_PUBLIC_JAY_MAIL") ||
  (/^[\s\S]*["']use client["']/.test(source) && source.includes("JAY_MAIL_API_KEY"))
);
assert.deepEqual(browserSecretReferences, []);
assert.match(read("lib/jay-mail.ts"), /^import "server-only";/);
assert.match(read("lib/jay-mail-events.ts"), /^import "server-only";/);
assert.match(read("lib/jay-mail-templates.ts"), /^import "server-only";/);

const directProviderCalls = productionSources.filter(({ file, source }) =>
  file.includes(`${path.sep}lib${path.sep}`) &&
  (/new\s+Resend\s*\(/.test(source) ||
    /api\.resend\.com|email-smtp\.|SendRawEmail|nodemailer\.createTransport/.test(source))
);
assert.deepEqual(directProviderCalls, []);

const paymentEventCallSites = productionSources
  .filter(({ source }) => source.includes('event: "payment.received"'))
  .map(({ file }) => path.relative(root, file).replaceAll("\\", "/"));
assert.deepEqual(paymentEventCallSites.sort(), ["lib/stripe-webhooks.ts"]);

const stripeWebhook = read("lib/stripe-webhooks.ts");
assert.match(stripeWebhook, /constructEvent/);
assert.match(stripeWebhook, /session\.payment_status === "paid"/);
assert.match(stripeWebhook, /record_flight_payment/);
assert.match(stripeWebhook, /jayMailIdempotency\.paymentReceived/);
assert.match(read("app/api/stripe/webhook/route.ts"), /handleStripeWebhook\(request\)/);
assert.match(read("app/api/payments/webhook/route.ts"), /handleStripeWebhook\(request\)/);

const durableRouteChecks = [
  ["app/api/consultation/route.ts", '.from("consultations")'],
  ["app/api/flight-request/route.ts", '.from("flight_requests")'],
  ["app/api/visa-request/route.ts", '.from("visa_requests")'],
  ["app/api/hotels/route.ts", '.from("hotel_requests")'],
  ["app/api/travel-advisor/route.ts", '.from("advisor_leads")'],
  ["app/api/portal/documents/route.ts", '.from("documents")'],
  ["app/api/visa/applications/route.ts", '.from("visa_applications")'],
  ["app/api/contact/route.ts", '.from("contact_messages")'],
];
for (const [route, durableOperation] of durableRouteChecks) {
  const source = read(route);
  const mailOperation = Math.max(
    source.lastIndexOf("sendJayMailEvent({"),
    source.lastIndexOf("sendInvoiceEmail("),
    source.lastIndexOf("sendLeadEmails("),
  );
  assert.ok(
    source.indexOf(durableOperation) < mailOperation,
    `${route} must perform its durable business operation before mail`,
  );
}

assert.doesNotMatch(
  read("app/api/payments/checkout/route.ts"),
  /sendJayMailEvent|sendInvoiceEmail/,
  "checkout must not send an invoice or payment email before verified payment and booking",
);

const flightBookingSource = read("lib/flight-bookings.ts");
const flightFulfillmentSource = flightBookingSource.slice(
  flightBookingSource.indexOf("export async function fulfillFlightBooking"),
);
assert.ok(
  flightFulfillmentSource.indexOf('"complete_flight_booking"') <
    flightFulfillmentSource.indexOf("await sendBookingConfirmation("),
  "flight fulfillment must commit the booking transaction before confirmation mail",
);

for (const route of [
  "app/api/flight-request/route.ts",
  "app/api/visa-request/route.ts",
  "app/api/hotels/route.ts",
  "app/api/travel-advisor/route.ts",
  "app/api/contact/route.ts",
]) {
  assert.match(read(route), /\.select\("id"\)\s*\.single\(\)/);
}

assert.match(
  read("app/api/portal/documents/route.ts"),
  /jayMailIdempotency\.documentUploaded\(data\.id\)/,
);
assert.match(
  read("lib/flight-bookings.ts"),
  /jayMailIdempotency\.flightBooked\(persisted\.id\)/,
);
assert.match(
  read("app/api/visa/applications/route.ts"),
  /jayMailIdempotency\.visaApplicationCreated\(application\.id\)/,
);

const compatibleResponses = new Map([
  ["app/api/consultation/route.ts", "Consultation request received. The team will confirm next steps."],
  ["app/api/flight-request/route.ts", "Flight request received."],
  ["app/api/visa-request/route.ts", "Visa request received."],
  ["app/api/hotels/route.ts", "Hotel inquiry received."],
  ["app/api/travel-advisor/route.ts", "Advisor inquiry received."],
  ["app/api/portal/documents/route.ts", "scanStatus: finalScanStatus"],
  ["lib/stripe-webhooks.ts", "NextResponse.json({ received: true })"],
  ["app/api/flights/orders/route.ts", "booking: publicBooking(result.booking)"],
  ["app/api/visa/applications/route.ts", "NextResponse.json({ data: application })"],
]);
for (const [route, responseFragment] of compatibleResponses) {
  assert.ok(read(route).includes(responseFragment), `${route} response contract changed`);
}

console.log(JSON.stringify({
  realTransactionalBody: "passed",
  stagingProjectGuard: "passed",
  configuredTemplateSelection: "passed",
  durableIdempotencyKeys: "passed",
  replay200: "passed",
  inProgress202: "accepted-retryable",
  conflict409: "integration-defect",
  ambiguous409: "reconciliation-required",
  quota403: "safe-structured-failure",
  rate429RetryAfter: "preserved",
  missingTemplate: "safe-skip",
  paymentRetryStableKey: "passed",
  flightBookingRetryStableKey: "passed",
  visaApplicationStableKey: "passed",
  browserSecretIsolation: "passed",
  verifiedWebhookOnly: "passed",
  routeResponseCompatibility: "passed",
  realProviderCalls: 0,
}, null, 2));
