"use client";

import { useId, useState, type ReactNode } from "react";
import {
  POPULAR_STATION_CODES,
  getStation,
  searchStations,
  type Station,
} from "@/lib/data/stations";

const POPULAR = POPULAR_STATION_CODES.map(getStation).filter((s): s is Station => !!s);

type Props = {
  label: string;
  icon: ReactNode;
  value: Station | null; // the station picked from the list (null while typing)
  onChange: (station: Station | null) => void;
  placeholder?: string;
};

/** "Delhi" stays "Delhi"; "Mumbai" becomes "Mumbai, Maharashtra" */
function placeLine(s: Station) {
  return s.city === s.state ? s.city : `${s.city}, ${s.state}`;
}

/**
 * A text box with a station dropdown (an "autocomplete" or "combobox").
 * Type a code, city or name → pick from the list with the mouse or the arrow keys + Enter.
 */
export function StationInput({ label, icon, value, onChange, placeholder }: Props) {
  const id = useId(); // unique ids so the label and the list are linked for screen readers
  const listId = `${id}-list`;

  const [query, setQuery] = useState(""); // what the user is typing
  const [open, setOpen] = useState(false); // is the dropdown showing?
  const [active, setActive] = useState(0); // which option the arrow keys are on

  // Before anything is typed, suggest popular stations.
  const options = query.trim() ? searchStations(query) : POPULAR;
  const showList = open && options.length > 0;

  // Once a station is picked, the box shows "New Delhi (NDLS)"; otherwise what was typed.
  const text = value ? `${value.name} (${value.code})` : query;

  function pick(station: Station) {
    onChange(station);
    setQuery("");
    setOpen(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && showList) {
      e.preventDefault(); // don't submit the form; pick the station instead
      pick(options[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-slate-800">
        {label}
      </label>

      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-500">
          {icon}
        </span>
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList ? `${id}-opt-${active}` : undefined}
          autoComplete="off"
          placeholder={placeholder}
          value={text}
          onChange={(e) => {
            setQuery(e.target.value);
            onChange(null); // typing again un-picks the station
            setActive(0);
            setOpen(true);
          }}
          onFocus={(e) => {
            e.target.select(); // select all, so typing replaces "New Delhi (NDLS)"
            setOpen(true);
          }}
          onBlur={() => setOpen(false)}
          onKeyDown={handleKeyDown}
          className="h-12 w-full rounded-lg border border-slate-300 bg-white pr-4 pl-12 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:border-navy-900 focus:ring-1 focus:ring-navy-900"
        />
      </div>

      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label={`${label} stations`}
          className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg"
        >
          {options.map((s, i) => (
            <li
              key={s.code}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              // onMouseDown (not onClick) runs before the input loses focus and closes the list
              onMouseDown={(e) => {
                e.preventDefault();
                pick(s);
              }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center justify-between gap-4 border-b border-slate-100 px-4 py-2.5 last:border-b-0 ${
                i === active ? "bg-navy-50" : ""
              }`}
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-navy-900">{s.name}</div>
                <div className="truncate text-xs text-slate-500">{placeLine(s)}</div>
              </div>
              <span className="shrink-0 text-xs font-medium text-slate-600">{s.code}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
