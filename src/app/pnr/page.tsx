import { Search } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { bookingStatusStyle, PassengerStatus } from "@/components/book/status";
import { TripSummary } from "@/components/book/TripSummary";
import type { ClassCode } from "@/lib/data/trains";
import { formatPnr, normalizePnr } from "@/lib/pnr";
import { findTrains } from "@/lib/search";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "PNR status · RailSetu" };

/** What the `pnr_status` database function returns: travel details only, no names. */
type PnrStatus = {
  pnr: string;
  train_number: string;
  from_station: string;
  to_station: string;
  journey_date: string;
  class: string;
  quota: string;
  status: string;
  passengers: { status: string; coach: string | null; seat: number | null; berth: string | null }[];
};

export default function PnrPage({ searchParams }: PageProps<"/pnr">) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-2xl font-semibold text-navy-900 sm:text-3xl">PNR status</h1>
      <p className="mt-1 text-slate-600">Check any booking with its 10-digit PNR. No login needed.</p>
      {/* The PNR comes from the URL (?pnr=…), which is only known per visit. */}
      <Suspense fallback={<PnrForm value="" />}>
        <PnrLookup searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/**
 * A plain HTML form: pressing "Check" loads /pnr?pnr=…, so a result can be bookmarked or
 * shared as a link, and it works even before the page's JavaScript has loaded.
 */
function PnrForm({ value }: { value: string }) {
  return (
    <form action="/pnr" method="get" className="mt-6 flex gap-3">
      <label className="sr-only" htmlFor="pnr">
        PNR number
      </label>
      <input
        id="pnr"
        name="pnr"
        defaultValue={value}
        placeholder="e.g. 452-1836097"
        inputMode="numeric"
        autoComplete="off"
        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-lg tracking-wider text-slate-900 outline-none focus:border-navy-700 focus:ring-2 focus:ring-navy-100"
      />
      <button
        type="submit"
        className="flex items-center gap-2 rounded-lg bg-navy-900 px-6 py-3 text-sm font-medium text-white hover:bg-navy-800"
      >
        <Search className="h-4 w-4" aria-hidden /> Check
      </button>
    </form>
  );
}

async function PnrLookup({ searchParams }: Pick<PageProps<"/pnr">, "searchParams">) {
  const raw = (await searchParams).pnr;
  const typed = (Array.isArray(raw) ? raw[0] : raw) ?? "";

  // Nothing typed yet: just the form.
  if (!typed.trim()) return <PnrForm value="" />;

  const pnr = normalizePnr(typed);
  if (!pnr) {
    return (
      <>
        <PnrForm value={typed} />
        <Message title="That's not a PNR" text="A PNR has 10 digits, like 452-1836097. You'll find it at the top of your ticket." />
      </>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <>
        <PnrForm value={typed} />
        <Message title="PNR lookup isn't set up" text="The Supabase keys are missing from .env.local." />
      </>
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("pnr_status", { p_pnr: pnr });
  const booking = data as PnrStatus | null;

  if (error || !booking) {
    return (
      <>
        <PnrForm value={formatPnr(pnr)} />
        <Message
          title={error ? "Couldn't check right now" : `No booking with PNR ${formatPnr(pnr)}`}
          text={error ? "Please try again in a moment." : "Check the number on your ticket and try again."}
        />
      </>
    );
  }

  const journey = findTrains(booking.from_station, booking.to_station, booking.journey_date).find(
    (j) => j.train.number === booking.train_number,
  );
  const status = bookingStatusStyle(booking.status);

  return (
    <>
      <PnrForm value={formatPnr(pnr)} />
      <article className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <header className="flex flex-wrap items-center justify-between gap-3 bg-navy-900 px-6 py-5 text-white">
          <div>
            <p className="text-xs tracking-wide text-navy-100 uppercase">PNR</p>
            <p className="text-2xl font-semibold tracking-wider">{formatPnr(pnr)}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${status.className}`}>{status.label}</span>
        </header>
        <div className="p-6">
          {journey ? (
            <TripSummary
              journey={journey}
              from={booking.from_station}
              to={booking.to_station}
              cls={booking.class as ClassCode}
              quota={booking.quota}
            />
          ) : (
            <p className="text-slate-700">
              Train {booking.train_number}, {booking.from_station} → {booking.to_station}, {booking.journey_date}
            </p>
          )}
        </div>
        <div className="border-t border-dashed border-slate-300 px-6 py-5">
          <h2 className="font-semibold text-navy-900">Passengers</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {booking.passengers.map((p, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-3">
                {/* Names aren't shown here: anyone with the PNR can see this page. */}
                <p className="font-medium text-slate-900">Passenger {i + 1}</p>
                <PassengerStatus status={p.status} coach={p.coach} seat={p.seat} berth={p.berth} />
              </li>
            ))}
          </ul>
        </div>
      </article>
    </>
  );
}

function Message({ title, text }: { title: string; text: string }) {
  return (
    <div className="mt-6 rounded-2xl border border-slate-200 bg-white px-6 py-8 text-center">
      <p className="font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-slate-600">{text}</p>
    </div>
  );
}
