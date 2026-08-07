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

export async function createDuffelOfferRequest(
  payload: DuffelRequest
) {
  if (!process.env.DUFFEL_ACCESS_TOKEN) {
    throw new Error("DUFFEL_ACCESS_TOKEN is not configured.");
  }

  const response = await fetch(
    "https://api.duffel.com/air/offer_requests",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.DUFFEL_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
        "Duffel-Version": "v2",
      },
      body: JSON.stringify({
        data: payload,
      }),
    }
  );

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const json = await response.json();

  return {
    live: true,
    data: json.data,
  };
}

export async function createDuffelOrder(
  payload: Record<string, unknown>
) {
  if (!process.env.DUFFEL_ACCESS_TOKEN) {
    throw new Error("DUFFEL_ACCESS_TOKEN is not configured.");
  }

  const response = await fetch(
    "https://api.duffel.com/air/orders",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.DUFFEL_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
        "Duffel-Version": "v2",
      },
      body: JSON.stringify({
        data: payload,
      }),
    }
  );

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const json = await response.json();

  return {
    live: true,
    data: json.data,
  };
}