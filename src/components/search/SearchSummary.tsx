"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { SearchForm } from "../SearchForm";
import type { Station } from "@/lib/data/stations";
import { CLASS_NAMES, type ClassCode } from "@/lib/data/trains";
import { formatDateLong } from "@/lib/dates";
import { quotaName } from "@/lib/booking-options";

type Props = {
  from: Station;
  to: Station;
  date: string;
  cls: ClassCode | "";
  quota: string;
  flexible: boolean;
};

/** The bar at the top of the results: what you searched for, with a button to change it. */
export function SearchSummary({ from, to, date, cls, quota, flexible }: Props) {
  const [editing, setEditing] = useState(false);

  return (
    <section className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex flex-wrap items-center gap-x-2 text-xl font-semibold text-navy-900 sm:text-2xl">
              <span>
                {from.name} ({from.code})
              </span>
              <ArrowRight size={20} aria-label="to" className="text-saffron-500" />
              <span>
                {to.name} ({to.code})
              </span>
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {formatDateLong(date)} · {cls ? `${CLASS_NAMES[cls]} (${cls})` : "All classes"} ·{" "}
              {quotaName(quota)} quota
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditing((e) => !e)}
            aria-expanded={editing}
            className="rounded-lg border border-navy-900 px-4 py-2.5 text-sm font-medium text-navy-900 hover:bg-navy-50"
          >
            {editing ? "Close" : "Modify search"}
          </button>
        </div>

        {editing && (
          <div className="mt-5">
            <SearchForm initial={{ from, to, date, cls, quota, flexible }} />
          </div>
        )}
      </div>
    </section>
  );
}
