import { TRAINS, type Train } from "./data/trains";
import { addDays, weekday, toMinutes } from "./dates";

/** One search result: a train you can take from `from` to `to` on the searched date. */
export type Journey = {
  train: Train;
  departTime: string; // "03:15", from the boarding stop
  arriveTime: string; // "08:32", at the alighting stop
  departDate: string; // "2026-12-28", the date you searched
  arriveDate: string; // may be the next day
  durationMins: number;
  distanceKm: number;
};

/** Every train from `from` to `to` on `date` ("YYYY-MM-DD"), earliest departure first. */
export function findTrains(from: string, to: string, date: string): Journey[] {
  const results: Journey[] = [];

  for (const train of TRAINS) {
    // Step 1: where are the two stations in this train's stop list? (-1 = not on this train)
    const fromIdx = train.stops.findIndex((s) => s[0] === from);
    const toIdx = train.stops.findIndex((s) => s[0] === to);

    // Step 2: skip this train if either station is missing, or `from` comes after `to`
    if (fromIdx === -1 || toIdx === -1 || fromIdx >= toIdx) continue;

    // Step 3: read the two stops
    const [, , dep, boardDay, boardKm] = train.stops[fromIdx];
    const [, arr, , alightDay, alightKm] = train.stops[toIdx];

    // Step 4: did the train leave its first station on a day it runs?
    //   origin date  = date − (boardDay − 1)
    //   arrival date = origin date + (alightDay − 1)
    const originDate = addDays(date, -(boardDay - 1));
    if (!train.runsOn.includes(weekday(originDate))) continue;
    const arriveDate = addDays(originDate, alightDay - 1);

    // Step 5: journey length in minutes, counted from the start of day 1 (1440 minutes per day).
    // dep/arr can't be null here: a boarding stop is never the last stop and an alighting stop
    // is never the first, so `!` is safe.
    const departAt = (boardDay - 1) * 1440 + toMinutes(dep!);
    const arriveAt = (alightDay - 1) * 1440 + toMinutes(arr!);

    // Step 6: add the result
    results.push({
      train,
      departTime: dep!,
      arriveTime: arr!,
      departDate: date,
      arriveDate,
      durationMins: arriveAt - departAt,
      distanceKm: alightKm - boardKm,
    });
  }

  // Step 7: earliest departure first
  results.sort((a, b) => toMinutes(a.departTime) - toMinutes(b.departTime));

  return results;
}
