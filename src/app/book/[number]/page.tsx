import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BookingFlow } from "@/components/book/BookingFlow";
import { TripSummary } from "@/components/book/TripSummary";
import { checkTrip, type TripRequest } from "@/lib/booking";
import { berthChoices } from "@/lib/passengers";
import { todayIST } from "@/lib/dates";
import { getCurrentUser } from "@/lib/supabase/user";

export const metadata: Metadata = { title: "Book · RailSetu" };

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default function BookPage({ params, searchParams }: PageProps<"/book/[number]">) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      {/* Who you are and what you're booking are only known per visit. */}
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <Booking params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Booking({ params, searchParams }: PageProps<"/book/[number]">) {
  const { number } = await params;
  const query = await searchParams;
  await connection(); // "today" must be worked out per visit

  const req: TripRequest = {
    trainNumber: number,
    from: first(query.from),
    to: first(query.to),
    date: first(query.date),
    cls: first(query.class),
    quota: first(query.quota),
  };

  // Booking needs a login. Send them to log in, then straight back to this exact page.
  const user = await getCurrentUser();
  if (!user) {
    const back = new URLSearchParams();
    for (const key of ["from", "to", "date", "class", "quota"]) {
      const value = first(query[key]);
      if (value) back.set(key, value);
    }
    redirect(`/login?next=${encodeURIComponent(`/book/${number}?${back}`)}`);
  }

  const checked = checkTrip(req, todayIST());
  if (!checked.ok) return <Problem message={checked.message} />;
  const { trip } = checked;
  if (trip.availability.status === "REGRET") {
    return <Problem message="This class is full on this date (no waiting list either). Try another class, train or date." />;
  }

  return (
    <>
      <h1 className="text-2xl font-semibold text-navy-900 sm:text-3xl">Book your ticket</h1>
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <TripSummary journey={trip.journey} from={req.from.toUpperCase()} to={req.to.toUpperCase()} cls={trip.cls} quota={trip.quota} />
      </section>
      <BookingFlow
        req={req}
        cls={trip.cls}
        fare={trip.fare}
        availability={trip.availability}
        berthChoices={berthChoices(trip.cls)}
        user={{ name: user.name, email: user.email }}
      />
    </>
  );
}

function Problem({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
      <h1 className="text-xl font-semibold text-navy-900">We can&apos;t book this</h1>
      <p className="mt-2 text-slate-600">{message}</p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-lg bg-navy-900 px-6 py-3 text-sm font-medium text-white hover:bg-navy-800"
      >
        Search again
      </Link>
    </div>
  );
}
