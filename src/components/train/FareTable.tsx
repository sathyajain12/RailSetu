import Link from "next/link";
import { CLASS_NAMES, type Train } from "@/lib/data/trains";
import { getFare } from "@/lib/fares";
import { getAvailability, describeAvailability } from "@/lib/availability";
import { STATUS_COLOR, STATUS_HINT } from "../train-styles";

type Props = {
  train: Train;
  distanceKm: number;
  /** Only when a journey date is known: then availability and Book links are shown too */
  booking?: { from: string; to: string; date: string; today: string };
};

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Fare for every class, split into its parts (the "fare breakdown" from the plan). */
export function FareTable({ train, distanceKm, booking }: Props) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      {/* Phones: the Base fare and Reservation columns are hidden and shown under the class name. */}
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-xs font-medium text-slate-500">
            <th scope="col" className="px-4 py-3 font-medium sm:px-5">Class</th>
            <th scope="col" className="hidden px-3 py-3 text-right font-medium sm:table-cell">Base fare</th>
            <th scope="col" className="hidden px-3 py-3 text-right font-medium sm:table-cell">Reservation</th>
            <th scope="col" className="px-3 py-3 text-right font-medium">Total</th>
            {booking && <th scope="col" className="px-4 py-3 font-medium sm:px-5">Availability</th>}
          </tr>
        </thead>
        <tbody>
          {train.classes.map((cls) => {
            const fare = getFare(distanceKm, cls, train.type);
            const availability = booking && getAvailability(train.number, booking.date, cls, booking.today);
            return (
              <tr key={cls} className="border-b border-slate-100 last:border-b-0">
                <th scope="row" className="px-4 py-3 text-left font-normal sm:px-5">
                  <span className="font-semibold text-slate-900">{cls}</span>{" "}
                  <span className="text-slate-500">{CLASS_NAMES[cls]}</span>
                  <span className="block text-xs text-slate-500 sm:hidden">
                    {rupees(fare.baseFare)} + {rupees(fare.reservationCharge)} reservation
                  </span>
                </th>
                <td className="hidden px-3 py-3 text-right tabular-nums text-slate-700 sm:table-cell">{rupees(fare.baseFare)}</td>
                <td className="hidden px-3 py-3 text-right tabular-nums text-slate-700 sm:table-cell">{rupees(fare.reservationCharge)}</td>
                <td className="px-3 py-3 text-right font-semibold tabular-nums text-slate-900">{rupees(fare.total)}</td>
                {booking && availability && (
                  <td className="px-4 py-3 sm:px-5">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                      <span
                        className={`font-medium ${STATUS_COLOR[availability.status]}`}
                        title={STATUS_HINT[availability.status]}
                      >
                        {describeAvailability(availability)}
                      </span>
                      {availability.status !== "REGRET" && (
                        <Link
                          href={`/book/${train.number}?${new URLSearchParams({
                            from: booking.from,
                            to: booking.to,
                            date: booking.date,
                            class: cls,
                          })}`}
                          className="rounded-md bg-saffron-500 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-saffron-600"
                        >
                          Book
                        </Link>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
