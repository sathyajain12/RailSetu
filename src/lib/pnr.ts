// PNR (Passenger Name Record): the 10-digit number that identifies one booking.
//
// Used on the server only (when a booking is saved), so it can use Node's `crypto`.

import { randomInt } from "node:crypto";

/**
 * A new random PNR, like "4521836097": always exactly 10 digits, never starting with 0.
 *
 * Uses crypto's randomInt, not Math.random(): PNRs are what people type to look up a
 * booking, so they mustn't be guessable from earlier ones.
 */
export function generatePnr(): string {
  const firstDigit = randomInt(1, 10); // 1..9
  const rest = randomInt(0, 10 ** 9).toString().padStart(9, "0"); // 000000000..999999999
  return `${firstDigit}${rest}`;
}

/**
 * Cleans up a PNR someone typed (for the PNR status page): "452-183 6097" → "4521836097".
 * Returns null if it isn't a PNR.
 */
export function normalizePnr(input: string): string | null {
  const digits = input.replace(/\D/g, ""); // remove non-digits
  return digits.length === 10 && digits[0] !== "0" ? digits : null; 
}

/** For display: "4521836097" → "452-1836097", easier to read out over the phone. */
export function formatPnr(pnr: string): string {
  return `${pnr.slice(0, 3)}-${pnr.slice(3)}`;
}
