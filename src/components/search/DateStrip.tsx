import Link from "next/link";
import { findTrains } from "@/lib/search";
import { addDays, daysBetween, formatDate } from "@/lib/dates";
import { BOOKING_WINDOW_DAYS } from "@/lib/booking-options";
import { searchUrl } from "@/lib/recent-searches";

type Props = {
  from: string;
  to: string;
  date: string;
  today: string;
  cls: string;
  quota: string;
  flexible: boolean;
};

/** The ±3-day strip: nearby dates with how many trains run on each. */
export function DateStrip({ from, to, date, today, cls, quota, flexible }: Props) {
  const days = [-3, -2, -1, 0, 1, 2, 3].map((offset) => addDays(date, offset));

  return (
    <nav aria-label="Nearby dates" className="-mx-6 overflow-x-auto px-6">
      <ul className="flex min-w-max gap-2">
        {days.map((d) => {
          const [weekday, dayMonth] = formatDate(d).split(", ");
          const ahead = daysBetween(today, d);
          const bookable = ahead >= 0 && ahead <= BOOKING_WINDOW_DAYS;
          const count = bookable ? findTrains(from, to, d).length : 0;
          const selected = d === date;

          const content = (
            <>
              <span className="block text-xs">{weekday}</span>
              <span className="block font-semibold">{dayMonth}</span>
              <span className="block text-xs">
                {!bookable ? "Not bookable" : count === 0 ? "No trains" : `${count} ${count === 1 ? "train" : "trains"}`}
              </span>
            </>
          );

          const box = "block w-28 rounded-lg border px-3 py-2 text-center";
          return (
            <li key={d}>
              {selected ? (
                <span aria-current="date" className={`${box} border-navy-900 bg-navy-900 text-white`}>
                  {content}
                </span>
              ) : bookable ? (
                <Link
                  href={searchUrl({ from, to, date: d, cls: cls || undefined, quota, flexible })}
                  className={`${box} border-slate-200 bg-white text-slate-800 hover:border-navy-900`}
                >
                  {content}
                </Link>
              ) : (
                <span className={`${box} border-slate-200 bg-slate-50 text-slate-400`}>{content}</span>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
