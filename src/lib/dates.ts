import type { Weekday } from "./data/trains";

// Dates travel around the app as plain "YYYY-MM-DD" strings (like the URL's ?date=2026-12-28).
// Inside these helpers we turn them into Date objects at UTC midnight and only ever use the
// UTC methods (getUTCDay, getUTCDate, ...). That way the result never depends on the timezone of
// the computer running the code: a laptop in India, a Vercel server in UTC, or a visitor abroad.

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000; // India is UTC + 5h 30m

/** "2026-12-28" → Date at 2026-12-28 00:00 UTC */
export function toDate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)); // JS months start at 0
}

/** Date → "2026-12-28" (read from its UTC parts) */
export function toISO(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** addDays("2026-12-30", 3) → "2027-01-02". n can be negative. */
export function addDays(iso: string, n: number): string {
  const date = toDate(iso);
  date.setUTCDate(date.getUTCDate() + n); // rolls over months and years automatically
  return toISO(date);
}

/** weekday("2026-12-28") → 1 (Monday). 0 = Sunday … 6 = Saturday, matching Train.runsOn. */
export function weekday(iso: string): Weekday {
  return toDate(iso).getUTCDay() as Weekday;
}

/** Today's date in India, even when the code runs on a UTC server. */
export function todayIST(): string {
  return toISO(new Date(Date.now() + IST_OFFSET_MS));
}

const displayFormat = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** daysBetween("2026-12-21", "2026-12-28") → 7. Negative if `to` is before `from`. */
export function daysBetween(from: string, to: string): number {
  // TODO: subtract the two dates' milliseconds (getTime()) and divide by the ms in one day
  const diffMs = toDate(to).getTime() - toDate(from).getTime();
    return Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);
}

/** "2026-12-28" → "Mon, 28 Dec" */
export function formatDate(iso: string): string {
  return displayFormat.format(toDate(iso));
}

/** "2027-01-10" → "Sun, 10 Jan 2027" (used where the year matters, like the date picker) */
export function formatDateLong(iso: string): string {
  return `${formatDate(iso)} ${iso.slice(0, 4)}`;
}

// ---------- Time helpers ----------

/** "08:32" → 512 (minutes since midnight) */
export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/** 317 → "5h 17m" */
export function formatDuration(mins: number): string {
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  return `${hours}h ${rest}m`;
}

/** The India date of a database timestamp: "2026-12-22T19:10:00+00:00" → "2026-12-23" (00:40 IST). */
export function istDateOf(timestamp: string): string {
  return toISO(new Date(Date.parse(timestamp) + (5 * 60 + 30) * 60_000));
}

/**
 * Hours from `now` until the train leaves your boarding station, in India time.
 * hoursUntilDeparture("2026-12-28", "16:55") → 24 when it's 16:55 on the 27th in India.
 * Negative once the train has left.
 */
export function hoursUntilDeparture(departDate: string, departTime: string, now: Date = new Date()): number {
  const [y, m, d] = departDate.split("-").map(Number);
  const [hh, mm] = departTime.split(":").map(Number);
  // Date.UTC reads the numbers as UTC time. The timetable is India time (UTC + 5:30),
  // so subtract 5h30m to get the real moment the train leaves.
  const departs = Date.UTC(y, m - 1, d, hh, mm) - (5 * 60 + 30) * 60_000;
  return (departs - now.getTime()) / 3_600_000; // 3,600,000 ms in an hour
}
