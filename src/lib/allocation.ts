// Seat allocation: who gets a confirmed berth (and which one), who's RAC, who's waitlisted.
//
// Simulated, like availability: there's no real seat map. The same PNR always gets the same
// seats, so a ticket never changes when you reload it.

import { hash, type Availability } from "./availability";
import type { ClassCode } from "./data/trains";

// ─── Berth types ────────────────────────────────────────────────────────────────────────

/** Sleeper berths: lower, middle, upper, side lower, side upper. Chair-car seats: window, middle, aisle. */
export type BerthType = "LB" | "MB" | "UB" | "SL" | "SU" | "WS" | "MS" | "AS";

export const BERTH_NAMES: Record<BerthType, string> = {
  LB: "Lower",
  MB: "Middle",
  UB: "Upper",
  SL: "Side lower",
  SU: "Side upper",
  WS: "Window",
  MS: "Middle",
  AS: "Aisle",
};

// ─── Coach layouts ──────────────────────────────────────────────────────────────────────
//
// `pattern` repeats along the coach. In 3A, seats 1–8 are LB MB UB LB MB UB SL SU, then 9–16
// are the same again, and so on. So seat 10 is a middle berth, and seat 15 is a side lower.

type Layout = { prefix: string; coaches: number; seatsPerCoach: number; pattern: BerthType[] };

export const LAYOUTS: Record<ClassCode, Layout> = {
  "1A": { prefix: "H", coaches: 1, seatsPerCoach: 24, pattern: ["LB", "UB", "LB", "UB"] },
  "2A": { prefix: "A", coaches: 3, seatsPerCoach: 48, pattern: ["LB", "UB", "LB", "UB", "SL", "SU"] },
  "3A": { prefix: "B", coaches: 6, seatsPerCoach: 72, pattern: ["LB", "MB", "UB", "LB", "MB", "UB", "SL", "SU"] },
  SL: { prefix: "S", coaches: 12, seatsPerCoach: 72, pattern: ["LB", "MB", "UB", "LB", "MB", "UB", "SL", "SU"] },
  EC: { prefix: "E", coaches: 2, seatsPerCoach: 56, pattern: ["WS", "AS", "AS", "WS"] },
  CC: { prefix: "C", coaches: 8, seatsPerCoach: 78, pattern: ["WS", "MS", "AS", "AS", "WS"] },
  "2S": { prefix: "D", coaches: 10, seatsPerCoach: 108, pattern: ["WS", "MS", "AS", "AS", "MS", "WS"] },
};

// ─── Input and output ───────────────────────────────────────────────────────────────────

export type PassengerInput = {
  name: string;
  age: number;
  gender: "M" | "F" | "T";
  /** What they asked for, or null for "no preference". */
  berthPref: BerthType | null;
};

/** One passenger's result. Same shape as a row in the `booking_passengers` table. */
export type Allocation = {
  coach: string | null; // "B3", or null when not confirmed
  seat: number | null; // 23
  berth: BerthType | null; // "LB"
  status: string; // "CNF", "RAC 4" or "WL 12"
};

type FreeSeat = { coach: string; seat: number; berth: BerthType };

// ─── Your part 1 ────────────────────────────────────────────────────────────────────────

/** Which kind of berth a seat number is: berthTypeAt("3A", 10) → "MB". */
export function berthTypeAt(cls: ClassCode, seat: number): BerthType {
  const pattern = LAYOUTS[cls].pattern;
  return pattern[(seat - 1) % pattern.length];
}

// ─── Already written: a run of free seats ───────────────────────────────────────────────

/**
 * Some free seats next to each other in one coach, so a group sits together. Which coach
 * and where in it come from the seed (the PNR), so different bookings land in different places.
 * Returns a few more than needed, so there's a choice when matching berth preferences.
 */
export function freeSeats(cls: ClassCode, seed: string, howMany: number): FreeSeat[] {
  const layout = LAYOUTS[cls];
  const h = hash(seed);
  const coach = `${layout.prefix}${(h % layout.coaches) + 1}`;
  const start = Math.floor(h / layout.coaches) % layout.seatsPerCoach; // 0-based
  const count = Math.min(howMany + 8, layout.seatsPerCoach);

  const seats: FreeSeat[] = [];
  for (let i = 0; i < count; i++) {
    const seat = ((start + i) % layout.seatsPerCoach) + 1;
    seats.push({ coach, seat, berth: berthTypeAt(cls, seat) });
  }
  return seats;
}

// ─── Your part 2 ────────────────────────────────────────────────────────────────────────

/**
 * Decide every passenger's status and, if confirmed, their seat.
 * Returns null if the class is full (REGRET): that booking isn't allowed.
 * The results are in the same order as `passengers`.
 */
export function allocate(
  cls: ClassCode,
  availability: Availability,
  passengers: PassengerInput[],
  seed: string,
): Allocation[] | null {
  // Step 1: REGRET means no booking at all.
  if (availability.status === "REGRET") return null;

  // Step 2: how many passengers get a confirmed seat?
  const confirmedCount =
    availability.status === "AVL" ? Math.min(availability.count, passengers.length) : 0;

  // Step 3: the free seats to choose from.
  const free = freeSeats(cls, seed, confirmedCount);

  const result: Allocation[] = [];

  passengers.forEach((p, i) => {
    if (i < confirmedCount) {
      // Step 4: confirmed. Take a seat matching their preference, else the first free one,
      // and remove it from `free` so nobody else gets it.
      let index = free.findIndex((s) => s.berth === p.berthPref);
      if (index === -1) index = 0;
      const [seat] = free.splice(index, 1);
      result.push({ coach: seat.coach, seat: seat.seat, berth: seat.berth, status: "CNF" });
    } else {
      // Step 5: not confirmed. Their place in the queue.
      const place = i - confirmedCount; // 0 for the first unconfirmed passenger
      let status: string;
      if (availability.status === "RAC") status = `RAC ${availability.count + place}`;
      else if (availability.status === "WL") status = `WL ${availability.count + place}`;
      else status = `WL ${place + 1}`; // AVL, but more passengers than seats
      result.push({ coach: null, seat: null, berth: null, status });
    }
  });

  return result;
}

// ─── Your part 3 ────────────────────────────────────────────────────────────────────────

/** The booking's overall status, for the `bookings` table: the worst of its passengers. */
export function bookingStatus(allocations: Allocation[]): "CONFIRMED" | "RAC" | "WAITLIST" {
  if (allocations.some((a) => a.status.startsWith("WL"))) return "WAITLIST";
  if (allocations.some((a) => a.status.startsWith("RAC"))) return "RAC";
  return "CONFIRMED";
}