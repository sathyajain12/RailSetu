import { BERTH_NAMES, type BerthType } from "@/lib/allocation";

/** How each overall booking status looks (e-ticket, PNR status, My Bookings). */
export const BOOKING_STATUS = {
  CONFIRMED: { label: "Confirmed", className: "bg-emerald-50 text-emerald-700" },
  RAC: { label: "RAC", className: "bg-amber-50 text-amber-700" },
  WAITLIST: { label: "Waitlisted", className: "bg-orange-50 text-orange-700" },
  CANCELLED: { label: "Cancelled", className: "bg-slate-100 text-slate-600" },
} as const;

export function bookingStatusStyle(status: string) {
  return BOOKING_STATUS[status as keyof typeof BOOKING_STATUS] ?? BOOKING_STATUS.CONFIRMED;
}

/** One passenger's status: "Confirmed · Coach B5 · Seat 9 · Lower", or their RAC/WL place. */
export function PassengerStatus({
  status,
  coach,
  seat,
  berth,
}: {
  status: string;
  coach: string | null;
  seat: number | null;
  berth: string | null;
}) {
  if (status === "CNF" && coach) {
    return (
      <div className="text-right">
        <p className="font-semibold text-emerald-700">Confirmed</p>
        <p className="text-sm text-slate-700">
          Coach {coach} · Seat {seat}
          {berth && ` · ${BERTH_NAMES[berth as BerthType] ?? berth}`}
        </p>
      </div>
    );
  }
  if (status === "CAN") {
    return <p className="text-right font-semibold text-slate-500">Cancelled</p>;
  }
  const isRac = status.startsWith("RAC");
  return (
    <div className="text-right">
      <p className={`font-semibold ${isRac ? "text-amber-700" : "text-orange-700"}`}>{isRac ? "RAC" : "Waitlisted"}</p>
      <p className="text-sm text-slate-700">{status}</p>
    </div>
  );
}
