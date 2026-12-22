"use server";

import { bookingStatus, type Allocation } from "@/lib/allocation";
import type { ClassCode } from "@/lib/data/trains";
import { normalizePnr } from "@/lib/pnr";
import { hoursUntilDeparture, refundQuote } from "@/lib/refunds";
import { findTrains } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

export type CancelResult = { ok: true; refund: number } | { ok: false; error: string };

/** Every refusal is also written to the server log, so a failed cancellation can be traced. */
function fail(error: string): CancelResult {
  console.warn("cancelPassengers refused:", error);
  return { ok: false, error };
}

/**
 * Cancels the chosen passengers on one of your bookings. Like booking, everything is checked
 * and worked out again here: the browser only says which booking and which passengers.
 */
export async function cancelPassengers(pnrInput: string, passengerIds: string[]): Promise<CancelResult> {
  const user = await getCurrentUser();
  if (!user) return fail("Your login has expired. Please log in again.");

  const pnr = normalizePnr(pnrInput);
  if (!pnr || !Array.isArray(passengerIds) || passengerIds.length === 0) {
    return fail("Choose at least one passenger to cancel.");
  }

  // Row Level Security: only your own booking comes back.
  const supabase = await createClient();
  const { data: booking } = await supabase.from("bookings").select("*").eq("pnr", pnr).maybeSingle();
  if (!booking) return fail("We couldn't find this booking.");
  const { data: passengers } = await supabase
    .from("booking_passengers")
    .select("id, status, coach, seat, berth")
    .eq("pnr", pnr);
  if (!passengers || passengers.length === 0) return fail("We couldn't find this booking.");

  const chosen = passengers.filter((p) => passengerIds.includes(p.id) && p.status !== "CAN");
  if (chosen.length !== new Set(passengerIds).size) {
    return fail("Some of those passengers are already cancelled. Reload the page and try again.");
  }

  // How long until the train leaves the boarding station?
  const journey = findTrains(booking.from_station, booking.to_station, booking.journey_date).find(
    (j) => j.train.number === booking.train_number,
  );
  if (!journey) return fail("We couldn't find this train's timings.");
  const hoursLeft = hoursUntilDeparture(journey.departDate, journey.departTime);
  if (hoursLeft <= 0) return fail("This train has already left, so the ticket can't be cancelled.");

  // Everyone on a booking paid the same, so one passenger's fare is the total ÷ passengers.
  const farePerPassenger = Math.round(booking.total_fare / passengers.length);
  const refund = chosen.reduce(
    (sum, p) => sum + refundQuote(farePerPassenger, booking.class as ClassCode, p.status, hoursLeft).refund,
    0,
  );

  // The booking's new status comes from whoever is still travelling.
  const remaining = passengers.filter((p) => p.status !== "CAN" && !passengerIds.includes(p.id));
  const newStatus = remaining.length === 0 ? "CANCELLED" : bookingStatus(remaining as Allocation[]);

  const { error } = await supabase.rpc("cancel_passengers", {
    p_pnr: pnr,
    p_passenger_ids: chosen.map((p) => p.id),
    p_refund: refund,
    p_new_status: newStatus,
  });
  if (error) {
    console.error("cancel_passengers failed:", error.code, error.message, error.details, error.hint);
    return fail("We couldn't cancel right now. Nothing has changed. Please try again.");
  }
  return { ok: true, refund };
}
