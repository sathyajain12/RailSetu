import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getStation } from "@/lib/data/stations";
import { TRAINS } from "@/lib/data/trains";
import { TYPE_BADGE } from "@/components/train-styles";

export const metadata: Metadata = {
  title: "Train schedules · RailSetu",
};

const byNumber = [...TRAINS].sort((a, b) => a.number.localeCompare(b.number));

/** Every train in the timetable, linking to its route and timings. */
export default function TrainsPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <h1 className="text-2xl font-semibold text-navy-900 sm:text-3xl">Train schedules</h1>
      <p className="mt-2 text-slate-600">Pick a train to see every stop, its timings and fares.</p>

      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {byNumber.map((train) => {
          const origin = train.stops[0][0];
          const destination = train.stops[train.stops.length - 1][0];
          return (
            <li key={train.number}>
              <Link
                href={`/train/${train.number}`}
                className="block h-full rounded-xl border border-slate-200 bg-white px-5 py-4 hover:border-navy-900"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-navy-900">
                    {train.number} · {train.name}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TYPE_BADGE[train.type]}`}>
                    {train.type}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-slate-600">
                  {getStation(origin)?.name}
                  <ArrowRight size={14} aria-label="to" className="text-saffron-500" />
                  {getStation(destination)?.name}
                  <span className="text-slate-400">· {train.stops.length} stops</span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
