import process from "node:process";

const token = process.env.DUFFEL_ACCESS_TOKEN?.trim();
if (!token) throw new Error("DUFFEL_ACCESS_TOKEN is required.");
if (!token.toLowerCase().includes("test")) {
  throw new Error("Refusing to run the integration probe with a non-test Duffel token.");
}

const headers = {
  Accept: "application/json",
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json",
  "Duffel-Version": "v2",
};

async function request(path, options = {}) {
  const response = await fetch(`https://api.duffel.com${path}`, {
    ...options,
    headers,
    signal: AbortSignal.timeout(30_000),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const first = payload.errors?.[0];
    throw new Error(
      `${response.status} ${first?.code || "duffel_error"}: ${first?.message || first?.title || "Request failed"}`,
    );
  }
  return payload.data;
}

const departure = new Date();
departure.setUTCDate(departure.getUTCDate() + 30);

const offerRequest = await request("/air/offer_requests", {
  method: "POST",
  body: JSON.stringify({
    data: {
      cabin_class: "economy",
      slices: [
        {
          origin: "LHR",
          destination: "JFK",
          departure_date: departure.toISOString().slice(0, 10),
        },
      ],
      passengers: [{ type: "adult" }],
    },
  }),
});

const candidate = offerRequest.offers?.find((offer) => !offer.partial);
if (!candidate?.id) throw new Error("Duffel returned no complete test offer.");

const offer = await request(`/air/offers/${encodeURIComponent(candidate.id)}?return_available_services=true`);
const passengerIds = (offer.passengers || []).map((passenger) => passenger.id).filter(Boolean);
if (passengerIds.length !== 1 || !passengerIds[0].startsWith("pas_")) {
  throw new Error("Duffel did not return the exact passenger ID required for order creation.");
}
if (!Number.isFinite(Number(offer.total_amount)) || !/^[A-Z]{3}$/.test(offer.total_currency || "")) {
  throw new Error("Duffel returned an invalid supplier amount or currency.");
}

console.log(
  JSON.stringify(
    {
      ok: true,
      liveMode: offer.live_mode,
      offerId: offer.id,
      passengerIds,
      supplierAmount: offer.total_amount,
      currency: offer.total_currency,
      expiresAt: offer.expires_at,
      identityDocumentsRequired: offer.passenger_identity_documents_required,
      availableServiceCount: Array.isArray(offer.available_services)
        ? offer.available_services.length
        : 0,
    },
    null,
    2,
  ),
);
