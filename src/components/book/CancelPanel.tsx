"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancelPassengers } from "@/app/ticket/actions";
import type { ClassCode } from "@/lib/data/trains";
import { CLERKAGE, refundQuote } from "@/lib/refunds";

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Plain-language version of the rule that applies right now. */
function ruleText(hoursLeft: number): string {
  if (hoursLeft > 48) return "More than 48 hours before departure: only a small flat fee is kept.";
  if (hoursLeft > 12) return "12–48 hours before departure: 25% of the fare is kept.";
  if (hoursLeft >= 4) return "4–12 hours before departure: 50% of the fare is kept.";
  return "Less than 4 hours before departure: confirmed tickets get no refund.";
}

/**
 * "Cancel ticket": pick passengers, see exactly what comes back, then confirm.
 * The amounts shown use the same refundQuote() the server uses when you confirm.
 */
export function CancelPanel({
  pnr,
  cls,
  farePerPassenger,
  hoursLeft,
  passengers,
}: {
  pnr: string;
  cls: ClassCode;
  farePerPassenger: number;
  hoursLeft: number;
  passengers: { id: string; name: string; status: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>(passengers.map((p) => p.id));
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const [cancelling, startCancelling] = useTransition();

  const quotes = passengers
    .filter((p) => selected.includes(p.id))
    .map((p) => ({ ...p, ...refundQuote(farePerPassenger, cls, p.status, hoursLeft) }));
  const totalRefund = quotes.reduce((sum, q) => sum + q.refund, 0);
  const anyWaiting = passengers.some((p) => p.status !== "CNF");

  function toggle(id: string) {
    setError(null);
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  function confirm() {
    setError(null);
    startCancelling(async () => {
      const result = await cancelPassengers(pnr, selected);
      if (!result.ok) return setError(result.error);
      setDone(result.refund);
      setOpen(false);
      router.refresh(); // reload the ticket from the database, now with the cancellations
    });
  }

  if (done !== null) {
    return (
      <p role="status" className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 print:hidden">
        Cancelled. A refund of <span className="font-semibold">{rupees(done)}</span> has been requested.
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-6 rounded-lg border border-red-300 px-6 py-3 text-sm font-medium text-red-700 hover:bg-red-50 print:hidden"
      >
        Cancel ticket
      </button>
    );
  }

  return (
    <section className="mt-6 rounded-2xl border border-red-200 bg-white p-6 print:hidden">
      <h2 className="text-lg font-semibold text-navy-900">Cancel ticket</h2>
      <p className="mt-1 text-sm text-slate-600">
        {ruleText(hoursLeft)}
        {anyWaiting && ` Waitlisted and RAC passengers only lose a ${rupees(CLERKAGE)} fee.`}
      </p>

      <fieldset className="mt-4">
        <legend className="text-sm font-medium text-slate-700">Who&apos;s cancelling?</legend>
        <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {passengers.map((p) => {
            const quote = refundQuote(farePerPassenger, cls, p.status, hoursLeft);
            return (
              <li key={p.id}>
                <label className="flex cursor-pointer items-center gap-3 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selected.includes(p.id)}
                    onChange={() => toggle(p.id)}
                    className="h-4 w-4 accent-navy-900"
                  />
                  <span className="flex-1 font-medium text-slate-900">{p.name}</span>
                  <span className="text-right text-sm text-slate-600">
                    {rupees(quote.refund)} back
                    <span className="block text-xs text-slate-400">{rupees(quote.charge)} kept</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>

      <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-4">
        <span className="text-slate-700">Refund</span>
        <span className="text-xl font-semibold text-slate-900">{rupees(totalRefund)}</span>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={confirm}
          disabled={cancelling || selected.length === 0}
          className="rounded-lg bg-red-600 px-6 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {cancelling
            ? "Cancelling…"
            : selected.length === 0
              ? "Choose who's cancelling"
              : `Cancel ${selected.length} passenger${selected.length === 1 ? "" : "s"}`}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          disabled={cancelling}
          className="rounded-lg px-6 py-3 text-sm font-medium text-navy-700 hover:bg-navy-50"
        >
          Keep my ticket
        </button>
      </div>
    </section>
  );
}
