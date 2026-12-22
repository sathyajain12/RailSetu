// Checks a booking request (train, stations, date, class) and works out its fare and
// availability. Used twice: by the booking page to show the trip, and again by the server
// when you pay, because anything sent from a browser could have been changed.

import { getAvailability, type Availability } from "./availability";
import { BOOKING_WINDOW_DAYS, isQuotaCode, type QuotaCode } from "./booking-options";
import { CLASS_NAMES, getTrain, type ClassCode } from "./data/trains";
import { daysBetween, hoursUntilDeparture, toDate, toISO } from "./dates";
import { getFare, type Fare } from "./fares";
import { findTrains, type Journey } from "./search";

export type TripRequest = { trainNumber: string; from: string; to: string; date: string; cls: string; quota: string };

export type Trip = {
  journey: Journey;
  cls: ClassCode;
  quota: QuotaCode;
  /** The fare for ONE passenger. */
  fare: Fare;
  availability: Availability;
};

/** A checked trip, or a plain-language reason it can't be booked. */
export function checkTrip(req: TripRequest, today: string, now: Date = new Date()): { ok: true; trip: Trip } | { ok: false; message: string } {
  const train = getTrain(req.trainNumber);
  if (!train) return { ok: false, message: "We couldn't find that train." };

  const date = req.date;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || toISO(toDate(date)) !== date) {
    return { ok: false, message: "The journey date isn't a valid date." };
  }
  const ahead = daysBetween(today, date);
  if (ahead < 0) return { ok: false, message: "That journey date has already passed." };
  if (ahead > BOOKING_WINDOW_DAYS) {
    return { ok: false, message: `Booking opens ${BOOKING_WINDOW_DAYS} days before the journey.` };
  }

  // findTrains already checks the stations are on this train, in the right order, and that
  // the train runs on this date from this station.
  const journey = findTrains(req.from.toUpperCase(), req.to.toUpperCase(), date).find(
    (j) => j.train.number === train.number,
  );
  if (!journey) return { ok: false, message: `Train ${train.number} doesn't run between these stations on this date.` };
  // Today's date isn't enough: today's train may already have gone.
  if (hoursUntilDeparture(journey.departDate, journey.departTime, now) <= 0) {
    return { ok: false, message: `This train left at ${journey.departTime} today. Pick a later train or another date.` };
  }

  const cls = req.cls.toUpperCase();
  if (!(cls in CLASS_NAMES) || !train.classes.includes(cls as ClassCode)) {
    return { ok: false, message: `Train ${train.number} doesn't have that class.` };
  }
  const quota = req.quota ? req.quota.toUpperCase() : "GN";
  if (!isQuotaCode(quota)) return { ok: false, message: "That quota isn't available." };

  return {
    ok: true,
    trip: {
      journey,
      cls: cls as ClassCode,
      quota,
      fare: getFare(journey.distanceKm, cls as ClassCode, train.type),
      availability: getAvailability(train.number, date, cls as ClassCode, today),
    },
  };
}
