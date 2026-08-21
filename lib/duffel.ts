import "server-only";

const DUFFEL_API_URL = "https://api.duffel.com";
const DUFFEL_VERSION = "v2";
const DEFAULT_TIMEOUT_MS = 20_000;

type DuffelRequest = {
  slices: {
    origin: string;
    destination: string;
    departure_date: string;
  }[];
  passengers: {
    type: "adult" | "child" | "infant_without_seat";
  }[];
  cabin_class?: string;
};

type DuffelEnvelope<T> = {
  data: T;
  meta?: Record<string, unknown>;
  errors?: Array<{
    code?: string;
    message?: string;
    title?: string;
    source?: { field?: string; pointer?: string };
  }>;
};

type DuffelFetchOptions = {
  method?: "GET" | "POST" | "PATCH";
  body?: Record<string, unknown>;
  retryGet?: boolean;
};

export class DuffelApiError extends Error {
  readonly status: number;
  readonly code: string | null;
  readonly details: DuffelEnvelope<unknown>["errors"];
  readonly outcomeMayBeAmbiguous: boolean;

  constructor(input: {
    message: string;
    status: number;
    code?: string | null;
    details?: DuffelEnvelope<unknown>["errors"];
    outcomeMayBeAmbiguous?: boolean;
  }) {
    super(input.message);
    this.name = "DuffelApiError";
    this.status = input.status;
    this.code = input.code ?? null;
    this.details = input.details;
    this.outcomeMayBeAmbiguous = input.outcomeMayBeAmbiguous ?? false;
  }
}

function accessToken() {
  const token = process.env.DUFFEL_ACCESS_TOKEN?.trim();
  if (!token) throw new Error("DUFFEL_ACCESS_TOKEN is not configured.");
  return token;
}

function timeoutMs() {
  const configured = Number(process.env.DUFFEL_TIMEOUT_MS || DEFAULT_TIMEOUT_MS);
  return Number.isFinite(configured) && configured >= 1_000
    ? configured
    : DEFAULT_TIMEOUT_MS;
}

function retryDelay(attempt: number) {
  return new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt));
}

async function duffelFetch<T>(
  path: string,
  options: DuffelFetchOptions = {},
): Promise<T> {
  const method = options.method ?? "GET";
  const maxAttempts = method === "GET" && options.retryGet !== false ? 3 : 1;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    let response: Response;

    try {
      response = await fetch(`${DUFFEL_API_URL}${path}`, {
        method,
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${accessToken()}`,
          "Content-Type": "application/json",
          "Duffel-Version": DUFFEL_VERSION,
        },
        body: options.body ? JSON.stringify({ data: options.body }) : undefined,
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs()),
      });
    } catch (error) {
      if (method === "GET" && attempt + 1 < maxAttempts) {
        await retryDelay(attempt);
        continue;
      }

      throw new DuffelApiError({
        message: error instanceof Error ? error.message : "Duffel request failed.",
        status: 0,
        outcomeMayBeAmbiguous: method === "POST",
      });
    }

    const payload = (await response.json().catch(() => ({}))) as DuffelEnvelope<T>;

    if (response.ok) return payload.data;

    if (
      method === "GET" &&
      attempt + 1 < maxAttempts &&
      (response.status === 429 || response.status >= 500)
    ) {
      await retryDelay(attempt);
      continue;
    }

    const firstError = payload.errors?.[0];
    const code = firstError?.code ?? null;
    const explicitlyNotCreated = code === "order_not_created";

    throw new DuffelApiError({
      message:
        firstError?.message ||
        firstError?.title ||
        `Duffel request failed with status ${response.status}.`,
      status: response.status,
      code,
      details: payload.errors,
      outcomeMayBeAmbiguous:
        method === "POST" && response.status >= 500 && !explicitlyNotCreated,
    });
  }

  throw new DuffelApiError({ message: "Duffel request failed.", status: 0 });
}

export async function createDuffelOfferRequest(payload: DuffelRequest) {
  return {
    live: true,
    data: await duffelFetch<Record<string, unknown>>("/air/offer_requests", {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
    }),
  };
}

export async function getDuffelOffer(offerId: string, includeServices = false) {
  const query = includeServices ? "?return_available_services=true" : "";
  return duffelFetch<Record<string, unknown>>(
    `/air/offers/${encodeURIComponent(offerId)}${query}`,
  );
}

export async function getDuffelSeatMaps(offerId: string) {
  return duffelFetch<unknown[]>(
    `/air/seat_maps?offer_id=${encodeURIComponent(offerId)}`,
  );
}

export async function updateDuffelOfferPassenger(
  offerId: string,
  passengerId: string,
  payload: Record<string, unknown>,
) {
  return duffelFetch<Record<string, unknown>>(
    `/air/offers/${encodeURIComponent(offerId)}/passengers/${encodeURIComponent(passengerId)}`,
    { method: "PATCH", body: payload },
  );
}

export async function createDuffelOrder(payload: Record<string, unknown>) {
  return {
    live: true,
    // Order creation is deliberately never retried. A timeout or some 5xx responses
    // can be ambiguous and retrying could create a duplicate airline booking.
    data: await duffelFetch<Record<string, unknown>>("/air/orders", {
      method: "POST",
      body: payload,
    }),
  };
}
