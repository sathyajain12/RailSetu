// Passenger checks, shared by the booking form (in the browser, for instant messages) and the
// server (the real check, since a browser can send anything).

import type { BerthType, PassengerInput } from "./allocation";
import type { ClassCode } from "./data/trains";

export const MAX_PASSENGERS = 6;

const GENDERS = ["M", "F", "T"] as const;

/** Which preferences make sense in this class: berths in sleeper classes, seats in chair cars. */
export function berthChoices(cls: ClassCode): BerthType[] {
  if (cls === "1A") return ["LB", "UB"];
  if (cls === "2A") return ["LB", "UB", "SL", "SU"];
  if (cls === "3A" || cls === "SL") return ["LB", "MB", "UB", "SL", "SU"];
  return ["WS", "AS"];
}

/** Checks the passenger list. Returns the cleaned-up list, or what's wrong in plain language. */
export function checkPassengers(
  input: unknown,
  cls: ClassCode,
): { ok: true; passengers: PassengerInput[] } | { ok: false; message: string } {
  if (!Array.isArray(input) || input.length < 1) return { ok: false, message: "Add at least one passenger." };
  if (input.length > MAX_PASSENGERS) return { ok: false, message: `One booking can have up to ${MAX_PASSENGERS} passengers.` };

  const allowedPrefs = berthChoices(cls);
  const passengers: PassengerInput[] = [];
  for (const [i, raw] of input.entries()) {
    const p = (raw ?? {}) as Record<string, unknown>;
    const label = `Passenger ${i + 1}`;
    const name = typeof p.name === "string" ? p.name.trim().replace(/\s+/g, " ") : "";
    const age = Number(p.age);
    if (name.length < 2 || name.length > 60) return { ok: false, message: `${label}: enter their full name.` };
    if (!Number.isInteger(age) || age < 1 || age > 125) return { ok: false, message: `${label}: enter an age from 1 to 125.` };
    if (!GENDERS.includes(p.gender as (typeof GENDERS)[number])) return { ok: false, message: `${label}: choose a gender.` };
    const pref = p.berthPref ? String(p.berthPref) : null;
    if (pref && !allowedPrefs.includes(pref as BerthType)) {
      return { ok: false, message: `${label}: that berth isn't available in this class.` };
    }
    passengers.push({ name, age, gender: p.gender as PassengerInput["gender"], berthPref: pref as BerthType | null });
  }
  return { ok: true, passengers };
}
