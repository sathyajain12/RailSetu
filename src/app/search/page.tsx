import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { getStation, type Station } from "@/lib/data/stations";
import { CLASS_NAMES, type ClassCode } from "@/lib/data/trains";
import { addDays, daysBetween, formatDateLong, toDate, toISO, todayIST } from "@/lib/dates";
import { BOOKING_WINDOW_DAYS, isQuotaCode } from "@/lib/booking-options";
import { buildResults } from "@/lib/results";
import { SearchSummary } from "@/components/search/SearchSummary";
import { DateStrip } from "@/components/search/DateStrip";
import { SearchResults } from "@/components/search/SearchResults";

export const metadata: Metadata = {
  title: "Train search results · RailSetu",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// The URL (?from=NDLS&to=BPL&date=...) is only known when someone visits, so the results are
// worked out per visit inside <Suspense>. The skeleton shows instantly while that happens.
export default function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<ResultsSkeleton />}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

/** ?a=1&a=2 gives an array; we only ever want one value. */
function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

type ParsedSearch =
  | { ok: true; from: Station; to: Station; date: string; cls: ClassCode | ""; quota: string; flexible: boolean }
  | { ok: false; title: string; message: string };

/** Checks every value in the URL. Anyone can type a URL, so nothing is trusted as-is. */
function parseSearch(params: Record<string, string | string[] | undefined>, today: string): ParsedSearch {
  const from = getStation(first(params.from).toUpperCase());
  const to = getStation(first(params.to).toUpperCase());
  const date = first(params.date);
  const clsParam = first(params.class).toUpperCase();
  const quotaParam = first(params.quota).toUpperCase();

  if (!from || !to) {
    return { ok: false, title: "Pick your stations", message: "We couldn't find one of the stations in this search." };
  }
  if (from.code === to.code) {
    return { ok: false, title: "Same station twice", message: "From and To need to be different stations." };
  }
  // Must look like YYYY-MM-DD *and* be a real day (rejects things like 2026-02-30).
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || toISO(toDate(date)) !== date) {
    return { ok: false, title: "Pick a journey date", message: "The date in this search isn't a valid date." };
  }
  const ahead = daysBetween(today, date);
  if (ahead < 0) {
    return { ok: false, title: "That date has passed", message: `${formatDateLong(date)} is in the past. Pick today or a later date.` };
  }
  if (ahead > BOOKING_WINDOW_DAYS) {
    return {
      ok: false,
      title: "Booking isn't open yet",
      message: `Tickets open ${BOOKING_WINDOW_DAYS} days before the journey. You can book up to ${formatDateLong(addDays(today, BOOKING_WINDOW_DAYS))}.`,
    };
  }

  return {
    ok: true,
    from,
    to,
    date,
    cls: clsParam in CLASS_NAMES ? (clsParam as ClassCode) : "",
    quota: isQuotaCode(quotaParam) ? quotaParam : "GN",
    flexible: first(params.flex) === "1",
  };
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  await connection(); // "today" must be worked out per visit, never frozen at build time
  const today = todayIST();

  const search = parseSearch(params, today);
  if (!search.ok) return <SearchProblem title={search.title} message={search.message} />;

  const { from, to, date, cls, quota, flexible } = search;
  const rows = buildResults(from.code, to.code, date, today);

  return (
    <>
      {/* key: start fresh (form closed, new values) whenever the search itself changes */}
      <SearchSummary
        key={`${from.code}-${to.code}-${date}-${cls}-${quota}`}
        from={from}
        to={to}
        date={date}
        cls={cls}
        quota={quota}
        flexible={flexible}
      />

      <div className="mx-auto max-w-6xl space-y-6 px-6 py-6">
        <DateStrip
          from={from.code}
          to={to.code}
          date={date}
          today={today}
          cls={cls}
          quota={quota}
          flexible={flexible}
        />

        {rows.length > 0 ? (
          <SearchResults
            key={`${from.code}-${to.code}-${date}`}
            rows={rows}
            from={from.code}
            to={to.code}
            selectedClass={cls}
          />
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <h2 className="text-lg font-semibold text-slate-900">No trains on {formatDateLong(date)}</h2>
            <p className="mt-2 text-slate-600">
              No train in our timetable runs from {from.name} to {to.name} on this day. Try another
              date above, or a different pair of stations.
            </p>
          </div>
        )}
      </div>
    </>
  );
}

function SearchProblem({ title, message }: { title: string; message: string }) {
  return (
    <div className="mx-auto max-w-xl px-6 py-16 text-center">
      <h1 className="text-2xl font-semibold text-navy-900">{title}</h1>
      <p className="mt-3 text-slate-600">{message}</p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-lg bg-navy-900 px-6 py-3 text-sm font-medium text-white hover:bg-navy-800"
      >
        Back to search
      </Link>
    </div>
  );
}

/** Grey placeholder shapes in the layout of the real page, shown while results load. */
function ResultsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading trains">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-5">
          <div className="h-7 w-80 max-w-full animate-pulse rounded bg-slate-200" />
          <div className="mt-2 h-4 w-56 animate-pulse rounded bg-slate-100" />
        </div>
      </div>
      <div className="mx-auto max-w-6xl space-y-4 px-6 py-6">
        <div className="h-16 animate-pulse rounded-lg bg-slate-200" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
        ))}
      </div>
    </div>
  );
}
