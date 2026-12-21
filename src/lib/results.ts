import type { ClassCode } from "./data/trains";
import { findTrains, type Journey } from "./search";
import { getAvailability, type Availability } from "./availability";
import { getFare, type Fare } from "./fares";

/** One class on one train: is there a seat, and what does it cost? */
export type ClassOption = {
  cls: ClassCode;
  availability: Availability;
  fare: Fare;
};

/** One row of search results: the journey plus every class it offers. */
export type ResultRow = Journey & { options: ClassOption[] };

/**
 * Everything the search results page shows: every train from `from` to `to` on `date`,
 * each with availability and fare for all of its classes ("all classes, one view").
 */
export function buildResults(from: string, to: string, date: string, today: string): ResultRow[] {
  return findTrains(from, to, date).map((journey) => ({
    ...journey,
    options: journey.train.classes.map((cls) => ({
      cls,
      availability: getAvailability(journey.train.number, date, cls, today),
      fare: getFare(journey.distanceKm, cls, journey.train.type),
    })),
  }));
}
