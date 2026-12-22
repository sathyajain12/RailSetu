import type { ClassCode } from "./data/trains";
import { daysBetween, todayIST } from "./dates";
import { BOOKING_WINDOW_DAYS } from "./booking-options";

// Simulated seat availability. Not random: the same train + date + class always gives the
// same answer on a given day, and dates further away have more seats (like the real thing).

export type AvailabilityStatus = "AVL" | "RAC" | "WL" | "REGRET";

export type Availability = {
  status: AvailabilityStatus;
  count: number; // seats available, RAC number or waitlist number (0 for REGRET)
};


/**
 * Turns any text into a whole number from 0 to 4,294,967,295.
 * The same text always gives the same number; a tiny change in the text gives a completely
 * different one. (This is the "FNV-1a" hash. You don't need to understand the maths inside.)
 */
export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Availability for one train, on one date, in one class. */
export function getAvailability(
  trainNumber: string,
  date: string,
  cls: ClassCode,
  today: string = todayIST(),
): Availability {
  const luck = hash(`${trainNumber}|${date}|${cls}`) / 2 ** 32;
  const daysAhead = Math.min(Math.max(daysBetween(today, date), 0), BOOKING_WINDOW_DAYS);
  const earliness = daysAhead / BOOKING_WINDOW_DAYS;
  const score = luck * 0.6 + earliness * 0.4;

  if (score >= 0.5) return { status: "AVL", count: 1 + Math.floor((score - 0.5) * 200) };
  if (score >= 0.35) return { status: "RAC", count: 1 + Math.floor((0.5 - score) * 100) };
  if (score >= 0.1) return { status: "WL", count: 1 + Math.floor((0.35 - score) * 400) };
  return { status: "REGRET", count: 0 };
}

/** { status: "WL", count: 23 } → "WL 23",  { status: "REGRET", count: 0 } → "REGRET" */
export function formatAvailability(a: Availability): string {
  
  return a.status === "REGRET" ? "REGRET" : `${a.status} ${a.count}`;
}

/** Plain words for travellers: "WL 23" → "Waitlist 23", "AVL 42" → "42 available". */
export function describeAvailability(a: Availability): string {
  switch (a.status) {
    case "AVL":
      return `${a.count} available`;
    case "RAC":
      return `RAC ${a.count}`;
    case "WL":
      return `Waitlist ${a.count}`;
    case "REGRET":
      return "No seats";
  }
}
