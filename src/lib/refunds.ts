// Cancellation and refunds: how much of a passenger's fare comes back when they cancel.
//
// Simplified from Indian Railways' rules: the closer to departure you cancel, the more is
// kept. Waitlisted and RAC tickets only lose a small fee, since they never had a berth.

import type { ClassCode } from "./data/trains";
import { roundUpTo5 } from "./fares";

/** The minimum kept per passenger for a confirmed ticket, by class. */
export const FLAT_CHARGE: Record<ClassCode, number> = {
  "1A": 240,
  EC: 240,
  "2A": 200,
  "3A": 180,
  CC: 180,
  SL: 120,
  "2S": 60,
};

/** The fee kept for cancelling a waitlisted or RAC ticket ("clerkage"), per passenger. */
export const CLERKAGE = 60;

// ─── Already written: time left before the train leaves ─────────────────────────────────

/**
 * Hours from `now` until the train leaves your boarding station, in India time.
 * hoursUntilDeparture("2026-12-28", "16:55") → 24 when it's 16:55 on the 27th in India.
 * Negative once the train has left.
 */
export function hoursUntilDeparture(departDate: string, departTime: string, now: Date = new Date()): number {
  const [y, m, d] = departDate.split("-").map(Number);
  const [hh, mm] = departTime.split(":").map(Number);
  // Date.UTC reads the numbers as UTC time. The timetable is India time (UTC + 5:30),
  // so subtract 5h30m to get the real moment the train leaves.
  const departs = Date.UTC(y, m - 1, d, hh, mm) - (5 * 60 + 30) * 60_000;
  return (departs - now.getTime()) / 3_600_000; // 3,600,000 ms in an hour
}

// ─── Your part 1 ────────────────────────────────────────────────────────────────────────

/**
 * How much is KEPT when one passenger cancels.
 *   fare      : what this passenger paid (₹)
 *   status    : their status: "CNF", "RAC 4", "WL 12"
 *   hoursLeft : from hoursUntilDeparture
 *
 * Check the rules in this order, and return as soon as one matches:
 *   1. The train has already left (hoursLeft <= 0)      → keep the whole fare
 *   2. Not confirmed (status isn't "CNF")               → keep CLERKAGE
 *   3. More than 48 hours left                          → keep FLAT_CHARGE[cls]
 *   4. More than 12 hours left                          → keep 25% of the fare, rounded up to ₹5,
 *                                                         but never less than FLAT_CHARGE[cls]
 *   5. At least 4 hours left                            → the same with 50%
 *   6. Less than 4 hours left                           → keep the whole fare
 */
export function cancellationCharge(fare: number, cls: ClassCode, status: string, hoursLeft: number): number {
  if (hoursLeft <= 0) return fare;
  if (status !== "CNF") return CLERKAGE;
  if (hoursLeft > 48) return FLAT_CHARGE[cls];
  if (hoursLeft > 12) return Math.max(FLAT_CHARGE[cls], roundUpTo5(fare * 0.25));
  if (hoursLeft >= 4) return Math.max(FLAT_CHARGE[cls], roundUpTo5(fare * 0.5));
  return fare;
  
}

// ─── Your part 2 ────────────────────────────────────────────────────────────────────────

export type RefundQuote = { charge: number; refund: number };

/**
 * The charge and the refund for one passenger. The charge can never be more than the fare
 * (a ₹50 ticket can't cost ₹60 to cancel), and charge + refund always equals the fare.
 */
export function refundQuote(fare: number, cls: ClassCode, status: string, hoursLeft: number): RefundQuote {
  const charge = Math.min(fare, cancellationCharge(fare, cls, status, hoursLeft));
  const refund = fare - charge;
  return { charge, refund };
}
