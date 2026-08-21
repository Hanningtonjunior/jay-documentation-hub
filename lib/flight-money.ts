const zeroDecimalCurrencies = new Set([
  "BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW", "MGA", "PYG",
  "RWF", "VND", "VUV", "XAF", "XOF", "XPF",
]);

export function currencyMinorFactor(currency: string) {
  return zeroDecimalCurrencies.has(currency.toUpperCase()) ? 1 : 100;
}

function amountText(value: string | number) {
  if (typeof value === "string") return value.trim();
  if (!Number.isFinite(value)) throw new Error("Money amount must be finite.");
  return value.toFixed(8).replace(/0+$/, "").replace(/\.$/, "");
}

export function amountToMinor(value: string | number, currency: string) {
  const text = amountText(value);
  const match = text.match(/^(\d+)(?:\.(\d+))?$/);
  if (!match) throw new Error("Money amount must be a non-negative decimal.");

  const factor = currencyMinorFactor(currency);
  const exponent = factor === 1 ? 0 : 2;
  const fraction = match[2] || "";
  const retainedFraction = fraction.slice(0, exponent).padEnd(exponent, "0");
  const discardedFraction = fraction.slice(exponent);
  if (/[1-9]/.test(discardedFraction)) {
    throw new Error(`${currency.toUpperCase()} amount has unsupported fractional precision.`);
  }

  const minor = BigInt(match[1]) * BigInt(factor) + BigInt(retainedFraction || "0");
  if (minor > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("Money amount is too large.");
  return Number(minor);
}

export function minorToAmount(minor: number, currency: string) {
  if (!Number.isSafeInteger(minor) || minor < 0) throw new Error("Minor amount must be a non-negative integer.");
  return minor / currencyMinorFactor(currency);
}

export function formatMinorAmount(minor: number, currency: string) {
  const factor = currencyMinorFactor(currency);
  return factor === 1
    ? String(minor)
    : `${Math.floor(minor / factor)}.${String(minor % factor).padStart(2, "0")}`;
}

export function flightMarkupBasisPoints(
  environment: Record<string, string | undefined> = process.env,
) {
  const raw = (environment.FLIGHT_MARKUP_PERCENT || "3").trim();
  const match = raw.match(/^(\d{1,3})(?:\.(\d{1,2}))?$/);
  if (!match) throw new Error("FLIGHT_MARKUP_PERCENT must be between 0 and 100.");
  const basisPoints = Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"));
  if (basisPoints > 10_000) throw new Error("FLIGHT_MARKUP_PERCENT must be between 0 and 100.");
  return basisPoints;
}

export function flightMarkupPercent(
  environment: Record<string, string | undefined> = process.env,
) {
  return flightMarkupBasisPoints(environment) / 100;
}

export function calculateFlightPriceMinor(
  supplierMinor: number,
  environment: Record<string, string | undefined> = process.env,
) {
  if (!Number.isSafeInteger(supplierMinor) || supplierMinor < 0) {
    throw new Error("Supplier amount must be a non-negative minor-unit integer.");
  }
  const basisPoints = flightMarkupBasisPoints(environment);
  const numerator = BigInt(supplierMinor) * BigInt(basisPoints);
  const markupMinor = Number((numerator + BigInt(5_000)) / BigInt(10_000));
  const customerMinor = supplierMinor + markupMinor;
  if (!Number.isSafeInteger(customerMinor)) throw new Error("Customer amount is too large.");
  return { supplierMinor, customerMinor, markupMinor, markupBasisPoints: basisPoints };
}

export function calculateFlightPrice(
  supplierAmount: string | number,
  environment: Record<string, string | undefined> = process.env,
  currency = "USD",
) {
  const price = calculateFlightPriceMinor(amountToMinor(supplierAmount, currency), environment);
  return {
    supplierAmount: minorToAmount(price.supplierMinor, currency),
    customerAmount: minorToAmount(price.customerMinor, currency),
    markupAmount: minorToAmount(price.markupMinor, currency),
  };
}

export function roundCurrency(value: number) {
  return minorToAmount(amountToMinor(value, "USD"), "USD");
}

export function stripeMinorAmount(amount: string | number, currency: string) {
  return amountToMinor(amount, currency);
}
