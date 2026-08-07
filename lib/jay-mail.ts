import "server-only";

export const JAY_MAIL_CAPABILITIES = {
  clientIdempotency: true,
  replyTo: true,
  templateSend: true,
} as const;

export const JAY_MAIL_REQUIRED_PERMISSION = "mail.send" as const;

export type JayMailSendRequest = {
  templateId: number;
  to: string;
  variables: Record<string, unknown>;
  idempotencyKey: string;
  replyTo?: string;
};

type JayMailResultBase = {
  status?: number;
  replyToApplied: boolean;
};

export type JayMailSendResult =
  | (JayMailResultBase & {
      ok: true;
      idempotencyApplied: true;
      state: "sent";
      status: 200;
      messageId: string | null;
      provider: string | null;
      replayed: boolean;
      retryable: false;
    })
  | (JayMailResultBase & {
      ok: true;
      idempotencyApplied: true;
      state: "in_progress";
      code: "idempotency_in_progress";
      status: 202;
      retryAfter?: string;
      retryable: true;
    })
  | (JayMailResultBase & {
      ok: false;
      idempotencyApplied: boolean;
      state: "failed" | "reconciliation_required";
      code:
        | "not_configured"
        | "invalid_configuration"
        | "timeout"
        | "network_error"
        | "idempotency_conflict"
        | "delivery_outcome_ambiguous"
        | "quota_exceeded"
        | "rate_limited"
        | "template_not_found"
        | "api_error"
        | "invalid_response";
      retryAfter?: string;
      retryable: boolean;
    });

type JayMailClientOptions = {
  apiUrl?: string;
  apiKey?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
};

function resolveSendUrl(value: string): URL | null {
  try {
    const url = new URL(value);

    if (!url.pathname.endsWith("/api/mail/send")) {
      url.pathname = "/api/mail/send";
      url.search = "";
      url.hash = "";
    }

    return url;
  } catch {
    return null;
  }
}

function configuredTimeout(value?: number) {
  if (value && Number.isFinite(value) && value >= 100 && value <= 60_000) {
    return value;
  }

  const fromEnvironment = Number(process.env.JAY_MAIL_TIMEOUT_MS || 10_000);
  return Number.isFinite(fromEnvironment) && fromEnvironment >= 100 && fromEnvironment <= 60_000
    ? fromEnvironment
    : 10_000;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function parseJsonResponse(response: Response): Promise<Record<string, unknown> | null> {
  try {
    const text = await response.text();
    if (!text || text.length > 65_536) return null;
    const parsed: unknown = JSON.parse(text);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function payloadCode(payload: Record<string, unknown> | null) {
  return typeof payload?.code === "string" ? payload.code : null;
}

export function createJayMailClient(options: JayMailClientOptions = {}) {
  const apiUrl = options.apiUrl ?? process.env.JAY_MAIL_API_URL;
  const apiKey = options.apiKey ?? process.env.JAY_MAIL_API_KEY;
  const timeoutMs = configuredTimeout(options.timeoutMs);
  const fetchImpl = options.fetchImpl ?? fetch;

  return {
    async send(message: JayMailSendRequest): Promise<JayMailSendResult> {
      const replyToApplied = Boolean(message.replyTo);
      const base = {
        replyToApplied,
      };

      if (!apiUrl || !apiKey) {
        return {
          ...base,
          ok: false,
          state: "failed",
          code: "not_configured",
          idempotencyApplied: false,
          replyToApplied: false,
          retryable: false,
        };
      }

      const sendUrl = resolveSendUrl(apiUrl);
      if (!sendUrl) {
        return {
          ...base,
          ok: false,
          state: "failed",
          code: "invalid_configuration",
          idempotencyApplied: false,
          replyToApplied: false,
          retryable: false,
        };
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetchImpl(sendUrl, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            templateId: message.templateId,
            to: message.to,
            variables: message.variables,
            idempotencyKey: message.idempotencyKey,
            replyTo: message.replyTo,
          }),
          cache: "no-store",
          signal: controller.signal,
        });
        const payload = await parseJsonResponse(response);
        const code = payloadCode(payload);
        const retryAfter = response.headers.get("retry-after") || undefined;

        if (response.status === 200 && payload?.success === true) {
          return {
            ...base,
            ok: true,
            state: "sent",
            idempotencyApplied: true,
            status: 200,
            messageId: typeof payload.messageId === "string" ? payload.messageId : null,
            provider: typeof payload.provider === "string" ? payload.provider : null,
            replayed:
              isRecord(payload.idempotency) && payload.idempotency.replayed === true,
            retryable: false,
          };
        }

        if (response.status === 202 && code === "IDEMPOTENCY_IN_PROGRESS") {
          return {
            ...base,
            ok: true,
            state: "in_progress",
            idempotencyApplied: true,
            code: "idempotency_in_progress",
            status: 202,
            retryAfter,
            retryable: true,
          };
        }

        if (response.status === 409 && code === "IDEMPOTENCY_CONFLICT") {
          return {
            ...base,
            ok: false,
            state: "failed",
            idempotencyApplied: true,
            code: "idempotency_conflict",
            status: 409,
            retryable: false,
          };
        }

        if (response.status === 409 && code === "DELIVERY_OUTCOME_AMBIGUOUS") {
          return {
            ...base,
            ok: false,
            state: "reconciliation_required",
            idempotencyApplied: true,
            code: "delivery_outcome_ambiguous",
            status: 409,
            retryable: false,
          };
        }

        if (response.status === 403 && code === "SEND_QUOTA_EXCEEDED") {
          return {
            ...base,
            ok: false,
            state: "failed",
            idempotencyApplied: true,
            code: "quota_exceeded",
            status: 403,
            retryable: false,
          };
        }

        if (response.status === 429 && code === "RATE_LIMIT_EXCEEDED") {
          return {
            ...base,
            ok: false,
            state: "failed",
            idempotencyApplied: true,
            code: "rate_limited",
            status: 429,
            retryAfter,
            retryable: true,
          };
        }

        if (response.status === 404 && code === "TEMPLATE_NOT_FOUND") {
          return {
            ...base,
            ok: false,
            state: "failed",
            idempotencyApplied: true,
            code: "template_not_found",
            status: 404,
            retryable: false,
          };
        }

        if (!response.ok) {
          return {
            ...base,
            ok: false,
            state: "failed",
            idempotencyApplied: true,
            code: "api_error",
            status: response.status,
            retryAfter,
            retryable: response.status >= 500,
          };
        }

        return {
          ...base,
          ok: false,
          state: "failed",
          idempotencyApplied: true,
          code: "invalid_response",
          status: response.status,
          retryable: false,
        };
      } catch (error) {
        const timedOut = controller.signal.aborted ||
          (error instanceof Error && error.name === "AbortError");

        return {
          ...base,
          ok: false,
          state: "failed",
          idempotencyApplied: true,
          code: timedOut ? "timeout" : "network_error",
          retryable: true,
        };
      } finally {
        clearTimeout(timeout);
      }
    },
  };
}

export async function sendJayMail(message: JayMailSendRequest) {
  return createJayMailClient().send(message);
}
