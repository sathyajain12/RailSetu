import { CheckCircle2, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { CancelPanel } from "@/components/book/CancelPanel";
import { PrintButton } from "@/components/book/PrintButton";
import { TripSummary } from "@/components/book/TripSummary";
import { bookingStatusStyle, PassengerStatus } from "@/components/book/status";
import type { ClassCode } from "@/lib/data/trains";
import { formatDateLong, istDateOf } from "@/lib/dates";
import { formatPnr, normalizePnr } from "@/lib/pnr";
import { hoursUntilDeparture } from "@/lib/refunds";
import { findTrains } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

export const metadata: Metadata = { title: "Your ticket · RailSetu" };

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
    .select("id, name, age, gender, coach, seat, berth, status")
    .eq("pnr", pnr)
    // In the order they were entered. (Bookings made before `seq` existed have none, so
    // they come last, sorted by id.)
    .order("seq", { ascending: true, nullsFirst: false })
    .order("id");
  const { data: refunds } = await supabase
    .from("refunds")
    .select("id, amount, created_at")
    .eq("pnr", pnr)
    .order("created_at");

  const journey = findTrains(booking.from_station, booking.to_station, booking.journey_date).find(
    (j) => j.train.number === booking.train_number,
  );
  const status = bookingStatusStyle(booking.status);

  // For the Cancel panel: who can still cancel, and how long until the train leaves.
  const allPassengers = passengers ?? [];
  const active = allPassengers.filter((p) => p.status !== "CAN");
  const hoursLeft = journey ? hoursUntilDeparture(journey.departDate, journey.departTime) : 0;
  const canCancel = active.length > 0 && hoursLeft > 0;
  const farePerPassenger = Math.round(booking.total_fare / Math.max(allPassengers.length, 1));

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
            {allPassengers.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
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

      {(booking.status === "RAC" || booking.status === "WAITLIST") && (
        <p className="mt-4 flex items-start gap-2 text-sm text-slate-600">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          Not everyone is confirmed yet. If the ticket is still waitlisted when the chart is prepared, the full fare is
          refunded.
        </p>
      )}

      {refunds && refunds.length > 0 && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-semibold text-navy-900">Refunds</h2>
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {refunds.map((r) => (
              <li key={r.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span className="text-slate-600">
                  Requested {formatDateLong(istDateOf(r.created_at))}
                </span>
                <span className="font-semibold text-slate-900">₹{r.amount.toLocaleString("en-IN")}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500">
            On a real booking, refunds reach your account in 5–7 working days. This is a demo, so no money moves.
          </p>
        </section>
      )}

      {active.length > 0 && hoursLeft <= 0 && (
        <p className="mt-6 rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-600 print:hidden">
          This train has already left, so the ticket can no longer be cancelled.
        </p>
      )}

      {canCancel && (
        <CancelPanel
          pnr={pnr}
          cls={booking.class as ClassCode}
          farePerPassenger={farePerPassenger}
          hoursLeft={hoursLeft}
          passengers={active.map((p) => ({ id: p.id, name: p.name, status: p.status }))}
        />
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
