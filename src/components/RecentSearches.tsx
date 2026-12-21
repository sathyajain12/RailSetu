"use client";

import { startTransition, useEffect, useState } from "react";
import Link from "next/link";
import { History } from "lucide-react";
import { getStation } from "@/lib/data/stations";
import { formatDate } from "@/lib/dates";
import { loadRecentSearches, searchUrl, type RecentSearch } from "@/lib/recent-searches";

/** "MMCT" → "Mumbai MMCT" */
function stationLabel(code: string) {
  const s = getStation(code);
  return s ? `${s.city} ${s.code}` : code;
}

/** The chips under the search form. Hidden until the user has searched at least once. */
export function RecentSearches() {
  // localStorage only exists in the browser, so read it after the page has loaded.
  const [searches, setSearches] = useState<RecentSearch[]>([]);
  useEffect(() => {
    const saved = loadRecentSearches();
    startTransition(() => setSearches(saved));
  }, []);

  if (searches.length === 0) return null;

  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      <span className="text-sm text-slate-600">Recent:</span>
      {searches.map((s) => (
        <Link
          key={`${s.from}-${s.to}-${s.date}`}
          href={searchUrl(s)}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-800 hover:border-navy-900"
        >
          <History size={14} className="text-slate-500" />
          {stationLabel(s.from)} to {stationLabel(s.to)} · {formatDate(s.date).split(", ")[1]}
        </Link>
      ))}
    </div>
  );
}
