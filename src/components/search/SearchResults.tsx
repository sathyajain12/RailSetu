"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { TrainCard } from "./TrainCard";
import { CLASS_NAMES, type ClassCode, type TrainType } from "@/lib/data/trains";
import { toMinutes } from "@/lib/dates";
import type { ResultRow } from "@/lib/results";

type SortKey = "departure" | "arrival" | "duration" | "fare";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "departure", label: "Departure (earliest)" },
  { key: "arrival", label: "Arrival (earliest)" },
  { key: "duration", label: "Duration (shortest)" },
  { key: "fare", label: "Fare (lowest)" },
];

const TIME_SLOTS = [
  { id: "early", label: "Early morning", range: "00:00 – 06:00", from: 0, to: 6 * 60 },
  { id: "morning", label: "Morning", range: "06:00 – 12:00", from: 6 * 60, to: 12 * 60 },
  { id: "afternoon", label: "Afternoon", range: "12:00 – 18:00", from: 12 * 60, to: 18 * 60 },
  { id: "night", label: "Night", range: "18:00 – 24:00", from: 18 * 60, to: 24 * 60 },
];

const ALL_CLASSES = Object.keys(CLASS_NAMES) as ClassCode[];

/** Adds `value` to the list if it's missing, removes it if it's there (for checkboxes). */
function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

/** Lowest fare on this train, looking only at the classes being shown. */
function lowestFare(row: ResultRow, classes: ClassCode[]) {
  const fares = row.options
    .filter((o) => classes.length === 0 || classes.includes(o.cls))
    .map((o) => o.fare.total);
  return fares.length ? Math.min(...fares) : Infinity;
}

type Props = {
  rows: ResultRow[];
  from: string;
  to: string;
  selectedClass: ClassCode | "";
};

export function SearchResults({ rows, from, to, selectedClass }: Props) {
  const [sort, setSort] = useState<SortKey>("departure");
  const [types, setTypes] = useState<TrainType[]>([]);
  const [slots, setSlots] = useState<string[]>([]);
  // If the search asked for a class, start with only trains that have it.
  const [classes, setClasses] = useState<ClassCode[]>(selectedClass ? [selectedClass] : []);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false); // phones only: filters start hidden

  // Only offer filter choices that exist in these results.
  const typesHere = [...new Set(rows.map((r) => r.train.type))];
  const classesHere = ALL_CLASSES.filter((c) => rows.some((r) => r.train.classes.includes(c)));

  const filterCount = types.length + slots.length + classes.length + (availableOnly ? 1 : 0);
  function clearFilters() {
    setTypes([]);
    setSlots([]);
    setClasses([]);
    setAvailableOnly(false);
  }

  // An empty list means "no filter": show everything.
  const visible = rows
    .filter((r) => types.length === 0 || types.includes(r.train.type))
    .filter((r) => classes.length === 0 || r.train.classes.some((c) => classes.includes(c)))
    .filter((r) => {
      if (slots.length === 0) return true;
      const t = toMinutes(r.departTime);
      return TIME_SLOTS.some((s) => slots.includes(s.id) && t >= s.from && t < s.to);
    })
    .filter(
      (r) =>
        !availableOnly ||
        // A train that has already left has no seats to offer.
        (!r.departed &&
          r.options.some(
          (o) =>
            o.availability.status === "AVL" && (classes.length === 0 || classes.includes(o.cls)),
          )),
    )
    .sort((a, b) => {
      switch (sort) {
        case "departure":
          return toMinutes(a.departTime) - toMinutes(b.departTime);
        case "arrival": // all trains leave on the same date, so departure + duration orders arrivals
          return (
            toMinutes(a.departTime) + a.durationMins - (toMinutes(b.departTime) + b.durationMins)
          );
        case "duration":
          return a.durationMins - b.durationMins;
        case "fare":
          return lowestFare(a, classes) - lowestFare(b, classes);
      }
    });

  return (
    // grid-cols-1 + min-w-0: a grid column normally grows to fit its widest content (here, the
    // row of class tiles). min-w-0 lets it shrink to the screen so that row scrolls instead.
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[250px_1fr]">
      {/* ---------- Filters ---------- */}
      <div className="min-w-0">
        <button
          type="button"
          onClick={() => setShowFilters((s) => !s)}
          aria-expanded={showFilters}
          aria-controls="search-filters"
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-navy-900 lg:hidden"
        >
          <SlidersHorizontal size={16} />
          {showFilters ? "Hide filters" : "Filters"}
          {filterCount > 0 && ` (${filterCount})`}
        </button>

        <aside
          id="search-filters"
          aria-label="Filters"
          className={`${showFilters ? "block" : "hidden"} mt-3 space-y-6 rounded-xl border border-slate-200 bg-white p-5 lg:mt-0 lg:block`}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Filters</h2>
            {filterCount > 0 && (
              <button type="button" onClick={clearFilters} className="text-sm text-navy-700 hover:underline">
                Clear all
              </button>
            )}
          </div>

          <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-800">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="h-4 w-4 accent-navy-900"
            />
            Only trains with seats available
          </label>

          <FilterGroup title="Class">
            {classesHere.map((c) => (
              <Check key={c} checked={classes.includes(c)} onChange={() => setClasses(toggle(classes, c))}>
                {CLASS_NAMES[c]} ({c})
              </Check>
            ))}
          </FilterGroup>

          <FilterGroup title="Departure time">
            {TIME_SLOTS.map((s) => (
              <Check key={s.id} checked={slots.includes(s.id)} onChange={() => setSlots(toggle(slots, s.id))}>
                {s.label} <span className="text-slate-500">{s.range}</span>
              </Check>
            ))}
          </FilterGroup>

          <FilterGroup title="Train type">
            {typesHere.map((t) => (
              <Check key={t} checked={types.includes(t)} onChange={() => setTypes(toggle(types, t))}>
                {t}
              </Check>
            ))}
          </FilterGroup>
        </aside>
      </div>

      {/* ---------- Results ---------- */}
      <div className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600" aria-live="polite">
            {visible.length === rows.length
              ? `${rows.length} ${rows.length === 1 ? "train" : "trains"}`
              : `Showing ${visible.length} of ${rows.length} trains`}
          </p>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            Sort by
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {SORTS.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {visible.length > 0 ? (
          <div className="space-y-4">
            {visible.map((row) => (
              <TrainCard key={row.train.number} row={row} from={from} to={to} selectedClass={selectedClass} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="font-medium text-slate-900">No trains match your filters.</p>
            <button type="button" onClick={clearFilters} className="mt-3 text-sm font-medium text-navy-700 hover:underline">
              Clear all filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-slate-900">{title}</legend>
      <div className="space-y-2">{children}</div>
    </fieldset>
  );
}

function Check({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: () => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-800">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 shrink-0 accent-navy-900" />
      <span>{children}</span>
    </label>
  );
}
