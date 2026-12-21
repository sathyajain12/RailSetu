// Recent searches are saved in the browser (localStorage), so they survive a page reload
// but stay on this device only. Only call these from the browser: in an event handler or useEffect.

export type RecentSearch = {
  from: string; // station code
  to: string;
  date: string; // "YYYY-MM-DD"
};

const STORAGE_KEY = "railsetu:recent-searches";
const MAX_SAVED = 3;

export function loadRecentSearches(): RecentSearch[] {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return []; // storage blocked or holding something unreadable: act as if empty
  }
}

/** Puts this search first, removes an older copy of the same search, keeps the newest 3. */
export function saveRecentSearch(search: RecentSearch): void {
  const others = loadRecentSearches().filter(
    (s) => !(s.from === search.from && s.to === search.to && s.date === search.date),
  );
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([search, ...others].slice(0, MAX_SAVED)));
  } catch {
    // storage full or blocked: not saving a recent search is fine
  }
}

/** The URL of the search results page for a search. */
export function searchUrl(params: {
  from: string;
  to: string;
  date: string;
  cls?: string;
  quota?: string;
  flexible?: boolean;
}): string {
  const query = new URLSearchParams({ from: params.from, to: params.to, date: params.date });
  if (params.cls) query.set("class", params.cls);
  if (params.quota) query.set("quota", params.quota);
  if (params.flexible) query.set("flex", "1");
  return `/search?${query}`;
}
