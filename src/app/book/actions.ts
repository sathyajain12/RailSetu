"use server";

// A Server Action: a function the booking page calls from the browser, but which runs on
// the server. That's where the real checks happen: the browser could send anything.

import { redirect } from "next/navigation";
import { allocate, bookingStatus } from "@/lib/allocation";
import { checkTrip, type TripRequest } from "@/lib/booking";
import { checkPassengers } from "@/lib/passengers";
import { todayIST } from "@/lib/dates";
import { generatePnr } from "@/lib/pnr";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

/** Postgres's error code for "this value already exists" (here: a PNR that's taken). */
const DUPLICATE_KEY = "23505";

export async function createBooking(req: TripRequest, passengersInput: unknown): Promise<{ error: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Your login has expired. Please log in again, then book." };

  // Check the trip again, with today's date as the server sees it.
  const checked = checkTrip(req, todayIST());
  if (!checked.ok) return { error: checked.message };
  const { trip } = checked;
  if (trip.availability.status === "REGRET") {
    return { error: "This class has just filled up. Please pick another class or train." };
  }

  const checkedPassengers = checkPassengers(passengersInput, trip.cls);
  if (!checkedPassengers.ok) return { error: checkedPassengers.message };
  const { passengers } = checkedPassengers;

  // The fare is worked out here, never taken from the browser.
  const totalFare = trip.fare.total * passengers.length;

  const supabase = await createClient();
  let pnr: string | null = null;

  // A new PNR could (very rarely) already be taken. The database refuses duplicates, so
  // just try again with a fresh one.
  for (let attempt = 1; attempt <= 5 && !pnr; attempt++) {
    const candidate = generatePnr();
    const allocations = allocate(trip.cls, trip.availability, passengers, candidate)!; // not null: REGRET was ruled out above

    const { error } = await supabase.rpc("create_booking", {
      p_pnr: candidate,
      p_train_number: trip.journey.train.number,
      p_from_station: req.from.toUpperCase(),
      p_to_station: req.to.toUpperCase(),
      p_journey_date: trip.journey.departDate,
      p_class: trip.cls,
      p_quota: trip.quota,
      p_status: bookingStatus(allocations),
      p_total_fare: totalFare,
      p_passengers: passengers.map((p, i) => ({
        name: p.name,
        age: p.age,
        gender: p.gender,
        ...allocations[i],
      })),
    });

    if (!error) pnr = candidate;
    else if (error.code !== DUPLICATE_KEY) {
      console.error("create_booking failed:", error.code, error.message, error.details, error.hint);
      return { error: "We couldn't save your booking. Nothing was charged. Please try again." };
    }
  }

  if (!pnr) return { error: "We couldn't save your booking. Nothing was charged. Please try again." };

  // redirect() works by throwing, so it must come last (and never inside a try block).
  redirect(`/ticket/${pnr}?booked=1`);
}
