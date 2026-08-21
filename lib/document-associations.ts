export function normalizeOptionalAssociationId(value: FormDataEntryValue | null | undefined) {
  if (value == null || typeof value !== "string") return null;
  const normalized = value.trim();
  if (!normalized || normalized.toLowerCase() === "undefined" || normalized.toLowerCase() === "null") return null;
  return normalized;
}
