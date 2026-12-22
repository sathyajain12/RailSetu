import { CheckCircle2, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PrintButton } from "@/components/book/PrintButton";
import { TripSummary } from "@/components/book/TripSummary";
import { BERTH_NAMES, type BerthType } from "@/lib/allocation";
import type { ClassCode } from "@/lib/data/trains";
import { formatPnr, normalizePnr } from "@/lib/pnr";
import { findTrains } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

export const metadata: Metadata = { title: "Your ticket · RailSetu" };

const BOOKING_STATUS = {
  CONFIRMED: { label: "Confirmed", className: "bg-emerald-50 text-emerald-700" },
  RAC: { label: "RAC", className: "bg-amber-50 text-amber-700" },
  WAITLIST: { label: "Waitlisted", className: "bg-orange-50 text-orange-700" },
  CANCELLED: { label: "Cancelled", className: "bg-slate-100 text-slate-600" },
} as const;

const GENDER_NAMES: Record<string, string> = { M: "Male", F: "Female", T: "Transgender" };

export default function TicketPage({ params, searchParams }: PageProps<"/ticket/[pnr]">) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <Ticket params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Ticket({ params, searchParams }: PageProps<"/ticket/[pnr]">) {
  const pnr = normalizePnr((await params).pnr);
  // ?booked=1 is added right after paying, to show the "Booking confirmed" message once.
  const justBooked = (await searchParams).booked === "1";
  if (!pnr) notFound();

  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/ticket/${pnr}`)}`);

  // Row Level Security only returns bookings that belong to this user, so someone else's
  // PNR simply comes back empty: the same "not found" as a PNR that doesn't exist.
  const supabase = await createClient();
  const { data: booking } = await supabase.from("bookings").select("*").eq("pnr", pnr).maybeSingle();
  if (!booking) notFound();
  const { data: passengers } = await supabase
    .from("booking_passengers")
    .select("name, age, gender, coach, seat, berth, status")
    .eq("pnr", pnr)
    .order("id");

  const journey = findTrains(booking.from_station, booking.to_station, booking.journey_date).find(
    (j) => j.train.number === booking.train_number,
  );
  const status = BOOKING_STATUS[booking.status as keyof typeof BOOKING_STATUS] ?? BOOKING_STATUS.CONFIRMED;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        {justBooked ? (
          <p className="flex items-center gap-2 font-medium text-emerald-700">
            <CheckCircle2 className="h-5 w-5" aria-hidden /> Booked! Your ticket is below.
          </p>
        ) : (
          <h1 className="text-xl font-semibold text-navy-900">Your ticket</h1>
        )}
        <PrintButton />
      </div>

      <article className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <header className="flex flex-wrap items-center justify-between gap-3 bg-navy-900 px-6 py-5 text-white">
          <div>
            <p className="text-xs tracking-wide text-navy-100 uppercase">PNR</p>
            <p className="text-2xl font-semibold tracking-wider">{formatPnr(pnr)}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${status.className}`}>{status.label}</span>
        </header>

        <div className="p-6">
          {journey ? (
            <TripSummary
              journey={journey}
              from={booking.from_station}
              to={booking.to_station}
              cls={booking.class as ClassCode}
              quota={booking.quota}
            />
          ) : (
            <p className="text-slate-700">
              Train {booking.train_number}, {booking.from_station} → {booking.to_station}, {booking.journey_date}
            </p>
          )}
        </div>

        <div className="border-t border-dashed border-slate-300 px-6 py-5">
          <h2 className="font-semibold text-navy-900">Passengers</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {(passengers ?? []).map((p, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="font-medium text-slate-900">{p.name}</p>
                  <p className="text-sm text-slate-500">
                    {p.age} · {GENDER_NAMES[p.gender] ?? p.gender}
                  </p>
                </div>
                <PassengerStatus status={p.status} coach={p.coach} seat={p.seat} berth={p.berth} />
              </li>
            ))}
          </ul>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 text-sm">
          <span className="text-slate-600">
            Total paid <span className="ml-1 text-base font-semibold text-slate-900">₹{booking.total_fare.toLocaleString("en-IN")}</span>
          </span>
          <span className="text-slate-500">Concept ticket: not valid for travel</span>
        </footer>
      </article>

      {booking.status !== "CONFIRMED" && (
        <p className="mt-4 flex items-start gap-2 text-sm text-slate-600">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          Not everyone is confirmed yet. If the ticket is still waitlisted when the chart is prepared, the full fare is
          refunded.
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3 print:hidden">
        <Link href="/bookings" className="rounded-lg border border-navy-900 px-6 py-3 text-sm font-medium text-navy-900 hover:bg-navy-50">
          My bookings
        </Link>
        <Link href="/" className="rounded-lg bg-navy-900 px-6 py-3 text-sm font-medium text-white hover:bg-navy-800">
          Book another trip
        </Link>
      </div>
    </>
  );
}

function PassengerStatus({ status, coach, seat, berth }: { status: string; coach: string | null; seat: number | null; berth: string | null }) {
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
  const isRac = status.startsWith("RAC");
  return (
    <div className="text-right">
      <p className={`font-semibold ${isRac ? "text-amber-700" : "text-orange-700"}`}>{isRac ? "RAC" : "Waitlisted"}</p>
      <p className="text-sm text-slate-700">{status}</p>
    </div>
  );
}
