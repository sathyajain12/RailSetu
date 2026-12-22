import { ArrowRight } from "lucide-react";
import { CLASS_NAMES, type ClassCode } from "@/lib/data/trains";
import { getStation } from "@/lib/data/stations";
import { formatDate, formatDuration } from "@/lib/dates";
import type { Journey } from "@/lib/search";
import { quotaName } from "@/lib/booking-options";

/** Train, stations, times and class: the top of the booking page and the e-ticket. */
export function TripSummary({
  journey,
  from,
  to,
  cls,
  quota,
}: {
  journey: Journey;
  from: string;
  to: string;
  cls: ClassCode;
  quota: string;
}) {
  const { train } = journey;

  return (
    <div>
      <p className="font-semibold text-navy-900">
        {train.number} · {train.name}
      </p>
      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <Stop time={journey.departTime} date={journey.departDate} code={from} />
        <div className="text-center text-xs text-slate-500">
          <ArrowRight className="mx-auto h-5 w-5 text-saffron-500" aria-label="to" />
          {formatDuration(journey.durationMins)}
          <br />
          {journey.distanceKm} km
        </div>
        <Stop time={journey.arriveTime} date={journey.arriveDate} code={to} alignRight />
      </div>
      <p className="mt-4 text-sm text-slate-600">
        {CLASS_NAMES[cls]} ({cls}) · {quotaName(quota)}
      </p>
    </div>
  );
}

function Stop({ time, date, code, alignRight }: { time: string; date: string; code: string; alignRight?: boolean }) {
  return (
    <div className={alignRight ? "text-right" : ""}>
      <p className="text-2xl font-semibold text-slate-900">{time}</p>
      <p className="text-sm text-slate-600">{formatDate(date)}</p>
      <p className="mt-1 text-sm font-medium text-slate-900">
        {getStation(code)?.name} ({code})
      </p>
    </div>
  );
}
