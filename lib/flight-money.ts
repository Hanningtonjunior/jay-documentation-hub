export function flightMarkupPercent(environment: Record<string, string | undefined> = process.env) {
  const value = Number(environment.FLIGHT_MARKUP_PERCENT || 3);
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new Error("FLIGHT_MARKUP_PERCENT must be between 0 and 100.");
  }
  return value;
}

export function roundCurrency(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateFlightPrice(supplierAmount: number, environment: Record<string, string | undefined> = process.env) {
  const customerAmount = roundCurrency(supplierAmount * (1 + flightMarkupPercent(environment) / 100));
  return { supplierAmount: roundCurrency(supplierAmount), customerAmount, markupAmount: roundCurrency(customerAmount - supplierAmount) };
}

const zeroDecimalCurrencies = new Set([
  "BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW", "MGA", "PYG",
  "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF",
]);

export function stripeMinorAmount(amount: number, currency: string) {
  return Math.round(amount * (zeroDecimalCurrencies.has(currency.toUpperCase()) ? 1 : 100));
}
