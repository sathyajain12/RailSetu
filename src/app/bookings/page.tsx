import { Ticket } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/supabase/user";

export const metadata: Metadata = { title: "My bookings · RailSetu" };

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

  // Step 10 (booking) and 11 (this list) fill this in. Until then, nobody has bookings.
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
