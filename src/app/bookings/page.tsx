import { Ticket } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getStation } from "@/lib/data/stations";
import { getTrain } from "@/lib/data/trains";
import { formatDateLong } from "@/lib/dates";
import { formatPnr } from "@/lib/pnr";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

export const metadata: Metadata = { title: "My bookings · RailSetu" };

const STATUS_LABEL: Record<string, string> = { CONFIRMED: "Confirmed", RAC: "RAC", WAITLIST: "Waitlisted", CANCELLED: "Cancelled" };
const STATUS_BADGE: Record<string, string> = {
  CONFIRMED: "bg-emerald-50 text-emerald-700",
  RAC: "bg-amber-50 text-amber-700",
  WAITLIST: "bg-orange-50 text-orange-700",
  CANCELLED: "bg-slate-100 text-slate-600",
};

export default function BookingsPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-2xl font-semibold text-navy-900 sm:text-3xl">My bookings</h1>
      <Suspense fallback={<div className="mt-6 h-48 animate-pulse rounded-2xl bg-slate-100" />}>
        <Bookings />
      </Suspense>
    </div>
  );
}

async function Bookings() {
  // Only for logged-in visitors. Everyone else goes to /login, and comes back here after.
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/bookings");

  // Row Level Security returns only this user's bookings, so no "where user_id = …" is needed.
  const supabase = await createClient();
  const { data: bookings } = await supabase
    .from("bookings")
    .select("pnr, train_number, from_station, to_station, journey_date, class, status, total_fare")
    .order("journey_date", { ascending: false });

  // Total refunded per booking (a booking can have several partial cancellations).
  const { data: refunds } = await supabase.from("refunds").select("pnr, amount");
  const refunded = new Map<string, number>();
  for (const r of refunds ?? []) refunded.set(r.pnr, (refunded.get(r.pnr) ?? 0) + r.amount);

  if (bookings && bookings.length > 0) {
    return (
      <ul className="mt-6 space-y-3">
        {bookings.map((b) => {
          const train = getTrain(b.train_number);
          return (
            <li key={b.pnr}>
              <Link
                href={`/ticket/${b.pnr}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 hover:border-navy-700"
              >
                <div>
                  <p className="font-semibold text-navy-900">
                    {getStation(b.from_station)?.name ?? b.from_station} → {getStation(b.to_station)?.name ?? b.to_station}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {formatDateLong(b.journey_date)} · {b.train_number} {train?.name} · {b.class}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">PNR {formatPnr(b.pnr)}</p>
                </div>
                <div className="text-right">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_BADGE[b.status] ?? STATUS_BADGE.CONFIRMED}`}>
                    {STATUS_LABEL[b.status] ?? b.status}
                  </span>
                  <p className="mt-2 text-sm font-medium text-slate-900">₹{b.total_fare.toLocaleString("en-IN")}</p>
                  {refunded.has(b.pnr) && (
                    <p className="text-xs text-emerald-700">₹{refunded.get(b.pnr)!.toLocaleString("en-IN")} refunded</p>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
      <Ticket className="mx-auto h-10 w-10 text-slate-300" aria-hidden />
      <p className="mt-3 font-medium text-slate-900">No bookings yet</p>
      <p className="mt-1 text-slate-600">Tickets you book will show up here, {user.name.split(" ")[0]}.</p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-lg bg-navy-900 px-6 py-3 text-sm font-medium text-white hover:bg-navy-800"
      >
        Search trains
      </Link>
    </div>
  );
}
