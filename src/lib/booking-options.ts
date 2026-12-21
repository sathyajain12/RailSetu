// Booking rules and choices shared by the search form, search results and availability.

/** Tickets can be booked from today up to this many days ahead. */
export const BOOKING_WINDOW_DAYS = 60;

export const QUOTAS = [
  { code: "GN", name: "General" },
  { code: "TQ", name: "Tatkal" },
  { code: "LD", name: "Ladies" },
  { code: "SS", name: "Senior Citizen" },
] as const;

export type QuotaCode = (typeof QUOTAS)[number]["code"];

export function quotaName(code: string): string {
  return QUOTAS.find((q) => q.code === code)?.name ?? "General";
}

export function isQuotaCode(code: string): code is QuotaCode {
  return QUOTAS.some((q) => q.code === code);
}
