export type ListingParams = Record<string, string | string[] | undefined>;
export const MARKETPLACE_PAGE_SIZE = 12;
export function queryText(params: ListingParams, key: string, maxLength = 120): string {
  const value = params[key];
  return (typeof value === "string" ? value : "").trim().slice(0, maxLength);
}
export function listingPage(value: unknown, total: number, size = MARKETPLACE_PAGE_SIZE) {
  const parsed = typeof value === "string" ? Number(value) : 1;
  const requested = Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
  return Math.min(requested, Math.max(1, Math.ceil(total / size)));
}
export function listingHref(path: string, params: ListingParams, updates: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (typeof value === "string" && value) query.set(key, value);
  for (const [key, value] of Object.entries(updates)) {
    if (value) query.set(key, value); else query.delete(key);
  }
  return `${path}?${query.toString()}#listing-results`;
}
