import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getStation } from "@/lib/data/stations";
import { CLASS_NAMES, TRAINS, getTrain, type Train } from "@/lib/data/trains";
import { daysBetween, formatDateLong, formatDuration, hoursUntilDeparture, toDate, toISO, todayIST, toMinutes } from "@/lib/dates";
import { BOOKING_WINDOW_DAYS } from "@/lib/booking-options";
import { findTrains } from "@/lib/search";
import { searchUrl } from "@/lib/recent-searches";
import { RouteTimeline } from "@/components/train/RouteTimeline";
import { FareTable } from "@/components/train/FareTable";
import { DAY_LETTERS, TYPE_BADGE } from "@/components/train-styles";

type Params = Promise<{ number: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Build a page for every train ahead of time: /train/12951, /train/12952, ...
// The route and fares never change, so these pages are ready instantly.
export function generateStaticParams() {
  return TRAINS.map((t) => ({ number: t.number }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const train = getTrain((await params).number);
  return {
    title: train ? `${train.number} ${train.name}: route, timings and fares · RailSetu` : "Train not found · RailSetu",
  };
}

export default async function TrainPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const train = getTrain((await params).number);
  if (!train) notFound(); // shows the 404 page; nothing below runs

  return (
    <>
      <TrainHeader train={train} />
      <div className="mx-auto max-w-6xl px-6 py-8">
        {/*
          The full route and fares are the same for everyone and were built ahead of time.
          Your trip (?from=…&to=…&date=…) is only known per visit, so it loads inside Suspense.
          Until it arrives, the fallback shows the same page without the highlighting.
        */}
        <Suspense fallback={<TrainBody train={train} />}>
          <TrainBodyForTrip train={train} searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

/** Origin → destination, overall time and distance */
function routeSummary(train: Train) {
  const first = train.stops[0];
  const last = train.stops[train.stops.length - 1];
  const mins = (last[3] - 1) * 1440 + toMinutes(last[1]!) - toMinutes(first[2]!);
  return { origin: first[0], destination: last[0], durationMins: mins, distanceKm: last[4] };
}

function TrainHeader({ train }: { train: Train }) {
  const { origin, destination, durationMins, distanceKm } = routeSummary(train);
  return (
    <section className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-6 py-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold text-navy-900 sm:text-3xl">
            {train.number} · {train.name}
          </h1>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_BADGE[train.type]}`}>{train.type}</span>
        </div>
        <p className="mt-2 flex flex-wrap items-center gap-x-2 text-slate-700">
          {getStation(origin)?.name} ({origin})
          <ArrowRight size={16} aria-label="to" className="text-saffron-500" />
          {getStation(destination)?.name} ({destination})
        </p>

        <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3 text-sm">
          <div>
            <dt className="text-slate-500">Journey</dt>
            <dd className="font-medium text-slate-900">
              {formatDuration(durationMins)} · {distanceKm} km · {train.stops.length} stops
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Runs on</dt>
            <dd className="flex gap-1.5 font-medium">
              {DAY_LETTERS.map((d, i) => (
                <span key={i} className={(train.runsOn as number[]).includes(i) ? "text-navy-900" : "text-slate-300 line-through"}>
                  {d}
                </span>
              ))}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Classes</dt>
            <dd className="font-medium text-slate-900">
              {train.classes.map((c) => `${CLASS_NAMES[c]} (${c})`).join(" · ")}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

type Trip = {
  fromIdx: number;
  toIdx: number;
  date?: string; // only when the date is valid, bookable and the train runs then
  today?: string;
  note?: string; // why there's no availability (e.g. the train doesn't run that day)
};

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/** Reads ?from=…&to=…&date=… and keeps only what makes sense for this train. */
async function TrainBodyForTrip({ train, searchParams }: { train: Train; searchParams: SearchParams }) {
  const params = await searchParams;
  await connection(); // "today" is worked out per visit
  const today = todayIST();

  const from = first(params.from).toUpperCase();
  const to = first(params.to).toUpperCase();
  const date = first(params.date);
  const fromIdx = train.stops.findIndex((s) => s[0] === from);
  const toIdx = train.stops.findIndex((s) => s[0] === to);

  // No sensible trip in the URL: just show the whole train.
  if (fromIdx === -1 || toIdx === -1 || fromIdx >= toIdx) return <TrainBody train={train} />;

  const trip: Trip = { fromIdx, toIdx };
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && toISO(toDate(date)) === date;
  if (validDate) {
    const ahead = daysBetween(today, date);
    if (ahead < 0 || ahead > BOOKING_WINDOW_DAYS) {
      trip.note = `${formatDateLong(date)} is outside the booking window, so availability isn't shown.`;
    } else {
      const journey = findTrains(from, to, date).find((j) => j.train.number === train.number);
      if (!journey) {
        trip.note = `This train doesn't leave ${getStation(from)?.name} on ${formatDateLong(date)}.`;
      } else if (hoursUntilDeparture(journey.departDate, journey.departTime) <= 0) {
        trip.note = `Today's train left ${getStation(from)?.name} at ${journey.departTime}, so it can't be booked.`;
      }
    }
    if (!trip.note) {
      trip.date = date;
      trip.today = today;
    }
  }
  return <TrainBody train={train} trip={trip} />;
}

function TrainBody({ train, trip }: { train: Train; trip?: Trip }) {
  const stops = train.stops;
  const segment = trip ? { from: stops[trip.fromIdx], to: stops[trip.toIdx] } : null;
  const distanceKm = segment ? segment.to[4] - segment.from[4] : stops[stops.length - 1][4];
  const fromCode = segment ? segment.from[0] : stops[0][0];
  const toCode = segment ? segment.to[0] : stops[stops.length - 1][0];

  return (
    <div className="space-y-10">
      {trip?.date && (
        <Link
          href={searchUrl({ from: fromCode, to: toCode, date: trip.date })}
          className="inline-flex items-center gap-2 text-sm font-medium text-navy-700 hover:underline"
        >
          <ArrowLeft size={16} /> Back to search results
        </Link>
      )}

      <section aria-labelledby="route-heading">
        <h2 id="route-heading" className="text-xl font-semibold text-slate-900">
          Route and timings
        </h2>
        <p className="mt-1 mb-4 text-sm text-slate-600">
          {segment
            ? `Your journey: ${getStation(fromCode)?.name} to ${getStation(toCode)?.name}, highlighted below. `
            : ""}
          Times are approximate and in IST.
        </p>
        <RouteTimeline train={train} fromIdx={trip?.fromIdx} toIdx={trip?.toIdx} />
      </section>

      <section aria-labelledby="fare-heading">
        <h2 id="fare-heading" className="text-xl font-semibold text-slate-900">
          Fares
        </h2>
        <p className="mt-1 mb-4 text-sm text-slate-600">
          {getStation(fromCode)?.name} to {getStation(toCode)?.name} ({distanceKm} km), per passenger
          {trip?.date ? `, on ${formatDateLong(trip.date)}` : ""}. Simulated fares, not real prices.
        </p>
        {trip?.note && (
          <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">{trip.note}</p>
        )}
        <FareTable
          train={train}
          distanceKm={distanceKm}
          booking={trip?.date && trip.today ? { from: fromCode, to: toCode, date: trip.date, today: trip.today } : undefined}
        />
      </section>
    </div>
  );
}
