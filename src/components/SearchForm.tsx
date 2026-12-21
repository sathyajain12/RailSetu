"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, CalendarDays, ChevronDown, MapPin, Search, TrainFront } from "lucide-react";
import { StationInput } from "./StationInput";
import type { Station } from "@/lib/data/stations";
import { CLASS_NAMES, type ClassCode } from "@/lib/data/trains";
import { addDays, formatDateLong, todayIST } from "@/lib/dates";
import { saveRecentSearch, searchUrl } from "@/lib/recent-searches";
import { BOOKING_WINDOW_DAYS, QUOTAS } from "@/lib/booking-options";

const CLASS_CODES = Object.keys(CLASS_NAMES) as ClassCode[];

const selectClass =
  "h-12 w-full appearance-none rounded-lg border border-slate-300 bg-white pr-10 pl-4 text-base text-slate-900 outline-none focus:border-navy-900 focus:ring-1 focus:ring-navy-900";

/** Values to start the form with, e.g. the current search on the results page. */
export type SearchFormInitial = {
  from?: Station;
  to?: Station;
  date?: string;
  cls?: ClassCode | "";
  quota?: string;
  flexible?: boolean;
};

export function SearchForm({ initial = {} }: { initial?: SearchFormInitial }) {
  const router = useRouter();

  const [from, setFrom] = useState<Station | null>(initial.from ?? null);
  const [to, setTo] = useState<Station | null>(initial.to ?? null);
  const [cls, setCls] = useState<ClassCode | "">(initial.cls ?? ""); // "" = all classes
  const [quota, setQuota] = useState(initial.quota ?? "GN");
  const [flexible, setFlexible] = useState(initial.flexible ?? false);
  const [error, setError] = useState("");

  // "Today" can't be worked out while the page is being pre-built on the server (it would be
  // frozen at build time), so the date starts empty and is filled in once the page is in the browser.
  const [today, setToday] = useState("");
  const [date, setDate] = useState(initial.date ?? "");
  useEffect(() => {
    const t = todayIST();
    startTransition(() => {
      setToday(t);
      setDate((d) => d || addDays(t, 1)); // default: tomorrow
    });
  }, []);

  const dateInput = useRef<HTMLInputElement>(null);

  function swap() {
    setFrom(to);
    setTo(from);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); // stop the browser's own page reload; we navigate ourselves

    if (!from || !to) return setError("Pick both stations from the list.");
    if (from.code === to.code) return setError("From and To can't be the same station.");
    if (!date) return setError("Pick a journey date.");
    setError("");

    saveRecentSearch({ from: from.code, to: to.code, date });
    router.push(
      searchUrl({ from: from.code, to: to.code, date, cls: cls || undefined, quota, flexible }),
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      noValidate
    >
      <div className="grid gap-4 lg:grid-cols-12 lg:gap-x-4 lg:gap-y-10">
        {/* Row 1: From  ⇄  To  |  Date */}
        <div className="lg:col-span-4">
          <StationInput
            label="From"
            icon={<TrainFront size={18} />}
            value={from}
            onChange={setFrom}
            placeholder="Station, city or code"
          />
        </div>

        <div className="flex justify-center lg:col-span-1 lg:items-end">
          <button
            type="button"
            onClick={swap}
            aria-label="Swap From and To stations"
            className="flex h-12 w-12 rotate-90 items-center justify-center rounded-full border border-slate-300 bg-white text-navy-900 hover:bg-navy-50 lg:rotate-0"
          >
            <ArrowLeftRight size={18} />
          </button>
        </div>

        <div className="lg:col-span-4">
          <StationInput
            label="To"
            icon={<MapPin size={18} />}
            value={to}
            onChange={setTo}
            placeholder="Station, city or code"
          />
        </div>

        <div className="lg:col-span-3">
          <span id="journey-date-label" className="mb-2 block text-sm font-medium text-slate-800">
            Journey date
          </span>
          {/*
            The browser's own date input looks different everywhere and shows dates like
            10/01/2027. So we show our own button ("Sun, 10 Jan 2027") and keep the real date
            input invisible on top of it; clicking the button opens the browser's calendar.
          */}
          <div className="relative">
            <button
              type="button"
              aria-labelledby="journey-date-label"
              aria-describedby="journey-date-value"
              onClick={() => dateInput.current?.showPicker()}
              className="flex h-12 w-full items-center gap-3 rounded-lg border border-slate-300 bg-white px-4 text-left text-base text-slate-900 outline-none focus:border-navy-900 focus:ring-1 focus:ring-navy-900"
            >
              <CalendarDays size={18} className="shrink-0 text-slate-500" />
              <span id="journey-date-value">{date ? formatDateLong(date) : "Select date"}</span>
            </button>
            <input
              ref={dateInput}
              type="date"
              tabIndex={-1}
              aria-hidden
              value={date}
              min={today || undefined}
              max={today ? addDays(today, BOOKING_WINDOW_DAYS) : undefined}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              className="pointer-events-none absolute inset-0 opacity-0"
            />
          </div>
        </div>

        {/* Row 2: Class | Quota | Flexible | Search */}
        <div className="relative lg:col-span-3">
          <select
            aria-label="Class"
            value={cls}
            onChange={(e) => setCls(e.target.value as ClassCode | "")}
            className={selectClass}
          >
            <option value="">All classes</option>
            {CLASS_CODES.map((c) => (
              <option key={c} value={c}>
                {CLASS_NAMES[c]} ({c})
              </option>
            ))}
          </select>
          <ChevronDown size={18} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-slate-500" />
        </div>

        <div className="relative lg:col-span-3">
          <select
            aria-label="Quota"
            value={quota}
            onChange={(e) => setQuota(e.target.value)}
            className={selectClass}
          >
            {QUOTAS.map((q) => (
              <option key={q.code} value={q.code}>
                {q.name}
              </option>
            ))}
          </select>
          <ChevronDown size={18} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-slate-500" />
        </div>

        <label className="flex cursor-pointer items-center gap-3 text-base text-slate-800 lg:col-span-3">
          <input
            type="checkbox"
            checked={flexible}
            onChange={(e) => setFlexible(e.target.checked)}
            className="h-4 w-4 shrink-0 accent-navy-900"
          />
          Flexible with dates (show ±3 days)
        </label>

        <div className="lg:col-span-3">
          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-saffron-500 text-base font-semibold text-navy-900 hover:bg-saffron-600"
          >
            <Search size={18} />
            Search trains
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}
