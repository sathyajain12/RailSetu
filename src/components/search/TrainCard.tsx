import Link from "next/link";
import { getStation } from "@/lib/data/stations";
import { CLASS_NAMES, type ClassCode } from "@/lib/data/trains";
import { daysBetween, formatDate, formatDuration } from "@/lib/dates";
import type { Availability } from "@/lib/availability";
import type { ClassOption, ResultRow } from "@/lib/results";

const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"]; // 0 = Sunday, like Train.runsOn

/** Plain language instead of codes: "WL 23" → "Waitlist 23" (a ground rule of the design). */
function statusText(a: Availability) {
  switch (a.status) {
    case "AVL":
      return `${a.count} available`;
    case "RAC":
      return `RAC ${a.count}`;
    case "WL":
      return `Waitlist ${a.count}`;
    case "REGRET":
      return "No seats";
  }
}

const STATUS_COLOR: Record<Availability["status"], string> = {
  AVL: "text-green-700",
  RAC: "text-amber-700",
  WL: "text-orange-700",
  REGRET: "text-slate-500",
};

const STATUS_HINT: Record<Availability["status"], string> = {
  AVL: "Confirmed seat",
  RAC: "Reservation Against Cancellation: you can board and share a berth until one frees up",
  WL: "Waitlisted: you get a seat only if others cancel",
  REGRET: "Fully booked, including the waitlist",
};

const TYPE_BADGE: Record<string, string> = {
  Rajdhani: "bg-red-50 text-red-800",
  Shatabdi: "bg-sky-50 text-sky-800",
  "Vande Bharat": "bg-navy-50 text-navy-800",
  Superfast: "bg-slate-100 text-slate-700",
  Express: "bg-slate-100 text-slate-700",
};

type Props = {
  row: ResultRow;
  from: string;
  to: string;
  selectedClass: ClassCode | "";
};

export function TrainCard({ row, from, to, selectedClass }: Props) {
  const { train } = row;
  const nextDay = daysBetween(row.departDate, row.arriveDate);
  const titleId = `train-${train.number}`;

  return (
    <article aria-labelledby={titleId} className="rounded-xl border border-slate-200 bg-white p-5">
      {/* Train name, type and the days it runs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id={titleId} className="text-lg font-semibold text-navy-900">
            <Link href={`/train/${train.number}`} className="hover:underline">
              {train.number} · {train.name}
            </Link>
          </h2>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_BADGE[train.type]}`}>
            {train.type}
          </span>
        </div>
        <div className="flex items-center gap-1 text-xs" aria-label="Runs on">
          <span className="mr-1 text-slate-500">Runs</span>
          {DAY_LETTERS.map((d, i) => {
            const runs = (train.runsOn as number[]).includes(i);
            return (
              <span
                key={i}
                className={runs ? "font-semibold text-navy-900" : "text-slate-300 line-through"}
              >
                {d}
              </span>
            );
          })}
        </div>
      </div>

      {/* Times: depart ─── duration ─── arrive */}
      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        <div>
          <div className="text-2xl font-semibold text-slate-900">{row.departTime}</div>
          <div className="text-sm text-slate-600">
            {getStation(from)?.name} ({from})
          </div>
          <div className="text-xs text-slate-500">{formatDate(row.departDate)}</div>
        </div>
        <div className="text-center text-xs text-slate-500">
          <div className="font-medium text-slate-700">{formatDuration(row.durationMins)}</div>
          <div className="my-1 flex items-center gap-1" aria-hidden>
            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
            <span className="h-px w-12 bg-slate-300 sm:w-24" />
            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
          </div>
          <div>{row.distanceKm} km</div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-semibold text-slate-900">
            {row.arriveTime}
            {nextDay > 0 && (
              <sup className="ml-1 text-xs font-medium text-saffron-600">+{nextDay}</sup>
            )}
          </div>
          <div className="text-sm text-slate-600">
            {getStation(to)?.name} ({to})
          </div>
          <div className="text-xs text-slate-500">{formatDate(row.arriveDate)}</div>
        </div>
      </div>

      {/* Every class side by side: the main thing IRCTC makes you click through one at a time */}
      {/* Phones: 2 tiles per row, so every class is visible. Wider screens: one row of tiles. */}
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:flex sm:overflow-x-auto sm:pb-1">
        {row.options.map((option) => (
          <li key={option.cls} className="min-w-0 sm:shrink-0">
            <ClassTile
              option={option}
              highlighted={option.cls === selectedClass}
              href={`/book/${train.number}?${new URLSearchParams({
                from,
                to,
                date: row.departDate,
                class: option.cls,
              })}`}
            />
          </li>
        ))}
      </ul>
    </article>
  );
}

function ClassTile({
  option,
  highlighted,
  href,
}: {
  option: ClassOption;
  highlighted: boolean;
  href: string;
}) {
  const { cls, availability, fare } = option;
  const soldOut = availability.status === "REGRET";

  const body = (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold text-slate-900">{cls}</span>
        <span className="font-semibold text-slate-900">₹{fare.total.toLocaleString("en-IN")}</span>
      </div>
      <div className="text-xs text-slate-500">{CLASS_NAMES[cls]}</div>
      <div
        className={`mt-2 text-sm font-medium ${STATUS_COLOR[availability.status]}`}
        title={STATUS_HINT[availability.status]}
      >
        {statusText(availability)}
      </div>
    </>
  );

  const base = `block h-full w-full sm:w-40 rounded-lg border px-3 py-2.5 ${
    highlighted ? "border-navy-900 ring-1 ring-navy-900" : "border-slate-200"
  }`;

  if (soldOut) {
    return (
      <div className={`${base} bg-slate-50 opacity-70`} aria-disabled>
        {body}
      </div>
    );
  }
  return (
    <Link
      href={href}
      className={`${base} bg-white hover:border-navy-900 hover:bg-navy-50`}
      aria-label={`Book ${CLASS_NAMES[cls]}, ${statusText(availability)}, ₹${fare.total}`}
    >
      {body}
    </Link>
  );
}
