"use client";

import { Building2, CreditCard, Info, Plus, Smartphone, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { createBooking } from "@/app/book/actions";
import { BERTH_NAMES, type BerthType } from "@/lib/allocation";
import { describeAvailability, type Availability } from "@/lib/availability";
import type { TripRequest } from "@/lib/booking";
import type { ClassCode } from "@/lib/data/trains";
import type { Fare } from "@/lib/fares";
import { checkPassengers, MAX_PASSENGERS } from "@/lib/passengers";
import { STATUS_COLOR } from "../train-styles";

type Step = "details" | "review" | "pay";

/** What the form holds while you type (age is text until it's checked). */
type PassengerDraft = { name: string; age: string; gender: "" | "M" | "F" | "T"; berthPref: "" | BerthType };

const GENDER_NAMES = { M: "Male", F: "Female", T: "Transgender" } as const;
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/**
 * The booking, one screen per job: who's travelling → check it → pay.
 * Everything stays in this component until "Pay", which calls the server.
 */
export function BookingFlow({
  req,
  cls,
  fare,
  availability,
  berthChoices,
  user,
}: {
  req: TripRequest;
  cls: ClassCode;
  fare: Fare;
  availability: Availability;
  berthChoices: BerthType[];
  user: { name: string; email: string };
}) {
  const [step, setStep] = useState<Step>("details");
  const [passengers, setPassengers] = useState<PassengerDraft[]>([
    { name: user.name, age: "", gender: "", berthPref: "" },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [paying, startPaying] = useTransition();

  const total = fare.total * passengers.length;

  function update(i: number, change: Partial<PassengerDraft>) {
    setPassengers((list) => list.map((p, j) => (j === i ? { ...p, ...change } : p)));
    setError(null); // they're fixing it, so the old message no longer applies
  }

  function goToReview() {
    const checked = checkPassengers(passengers, cls);
    if (!checked.ok) return setError(checked.message);
    setError(null);
    setStep("review");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function pay() {
    setError(null);
    startPaying(async () => {
      // On success the server sends us to the ticket page, so this only returns on a problem.
      const result = await createBooking(req, passengers);
      if (result?.error) setError(result.error);
    });
  }

  const errorBox = error && (
    <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
      {error}
    </p>
  );

  return (
    <div className="mt-6 space-y-6">
      <Steps step={step} />
      <AvailabilityNote availability={availability} count={passengers.length} />

      {step === "details" && (
        <>
          {passengers.map((p, i) => (
            <fieldset key={i} className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <legend className="font-semibold text-navy-900">Passenger {i + 1}</legend>
                {passengers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setPassengers((list) => list.filter((_, j) => j !== i))}
                    className="flex items-center gap-1 text-sm text-slate-500 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden /> Remove
                  </button>
                )}
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_6rem]">
                <Field label="Full name">
                  <input className={inputClass} value={p.name} onChange={(e) => update(i, { name: e.target.value })} autoComplete="off" />
                </Field>
                <Field label="Age">
                  <input
                    className={inputClass}
                    value={p.age}
                    onChange={(e) => update(i, { age: e.target.value.replace(/\D/g, "").slice(0, 3) })}
                    inputMode="numeric"
                  />
                </Field>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Gender">
                  <select className={inputClass} value={p.gender} onChange={(e) => update(i, { gender: e.target.value as PassengerDraft["gender"] })}>
                    <option value="">Choose…</option>
                    {Object.entries(GENDER_NAMES).map(([code, name]) => (
                      <option key={code} value={code}>
                        {name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={cls === "CC" || cls === "EC" || cls === "2S" ? "Seat preference" : "Berth preference"}>
                  <select className={inputClass} value={p.berthPref} onChange={(e) => update(i, { berthPref: e.target.value as PassengerDraft["berthPref"] })}>
                    <option value="">No preference</option>
                    {berthChoices.map((b) => (
                      <option key={b} value={b}>
                        {BERTH_NAMES[b]}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </fieldset>
          ))}

          {passengers.length < MAX_PASSENGERS && (
            <button
              type="button"
              onClick={() => setPassengers((list) => [...list, { name: "", age: "", gender: "", berthPref: "" }])}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 py-4 text-sm font-medium text-navy-700 hover:border-navy-700"
            >
              <Plus className="h-4 w-4" aria-hidden /> Add passenger ({passengers.length} of {MAX_PASSENGERS})
            </button>
          )}

          <p className="text-sm text-slate-600">
            Your ticket will be saved to your account (<span className="font-medium text-slate-900">{user.email}</span>).
          </p>
          {errorBox}
          <FareBar fare={fare} count={passengers.length} total={total}>
            <button type="button" onClick={goToReview} className={primaryButton}>
              Continue
            </button>
          </FareBar>
        </>
      )}

      {step === "review" && (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-navy-900">Passengers</h2>
              <button type="button" onClick={() => setStep("details")} className="text-sm font-medium text-navy-700 hover:underline">
                Edit
              </button>
            </div>
            <ul className="mt-3 divide-y divide-slate-100">
              {passengers.map((p, i) => (
                <li key={i} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                  <span className="font-medium text-slate-900">
                    {i + 1}. {p.name.trim()}
                  </span>
                  <span className="text-slate-600">
                    {p.age} · {p.gender && GENDER_NAMES[p.gender]} · {p.berthPref ? BERTH_NAMES[p.berthPref] : "No preference"}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <FareBreakdown fare={fare} count={passengers.length} total={total} />
          <FareBar fare={fare} count={passengers.length} total={total}>
            <button type="button" onClick={() => setStep("pay")} className={primaryButton}>
              Continue to payment
            </button>
          </FareBar>
        </>
      )}

      {step === "pay" && (
        <MockPayment total={total} paying={paying} onPay={pay} onBack={() => setStep("review")} errorBox={errorBox} />
      )}
    </div>
  );
}

// ─── Pieces ─────────────────────────────────────────────────────────────────────────────

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-navy-700 focus:ring-2 focus:ring-navy-100";
const primaryButton =
  "rounded-lg bg-saffron-500 px-6 py-3 text-sm font-semibold text-navy-900 hover:bg-saffron-600 disabled:cursor-wait disabled:opacity-60";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      {children}
    </label>
  );
}

function Steps({ step }: { step: Step }) {
  const steps: [Step, string][] = [
    ["details", "Passengers"],
    ["review", "Review"],
    ["pay", "Payment"],
  ];
  const current = steps.findIndex(([s]) => s === step);
  return (
    <ol className="flex gap-2 text-sm">
      {steps.map(([s, label], i) => (
        <li
          key={s}
          aria-current={i === current ? "step" : undefined}
          className={`flex-1 border-t-4 pt-2 ${i <= current ? "border-saffron-500 font-medium text-navy-900" : "border-slate-200 text-slate-500"}`}
        >
          {i + 1}. {label}
        </li>
      ))}
    </ol>
  );
}

/** What the availability means for this booking, in plain words. */
function AvailabilityNote({ availability, count }: { availability: Availability; count: number }) {
  let text: string;
  if (availability.status === "AVL") {
    text =
      count <= availability.count
        ? "Seats are available, so everyone gets a confirmed berth."
        : `Only ${availability.count} seat${availability.count === 1 ? "" : "s"} left: the rest of your group will be waitlisted.`;
  } else if (availability.status === "RAC") {
    text = "You'll get RAC: you can board and share a side-lower berth. It may become a full berth before the journey.";
  } else {
    text = "You'll be on the waiting list. You can travel only if it's confirmed; if not, the full fare is refunded.";
  }
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
      <span className={`shrink-0 rounded-md px-2 py-0.5 font-semibold ${STATUS_COLOR[availability.status]}`}>
        {describeAvailability(availability)}
      </span>
      <span className="text-slate-700">{text}</span>
    </div>
  );
}

function FareBreakdown({ fare, count, total }: { fare: Fare; count: number; total: number }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 text-sm">
      <h2 className="font-semibold text-navy-900">Fare</h2>
      <dl className="mt-3 space-y-2">
        <Row label={`Base fare × ${count}`} value={rupees(fare.baseFare * count)} />
        <Row label={`Reservation charge × ${count}`} value={rupees(fare.reservationCharge * count)} />
        <div className="border-t border-slate-100 pt-2">
          <Row label="Total" value={rupees(total)} strong />
        </div>
      </dl>
    </section>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? "text-base font-semibold text-slate-900" : "text-slate-600"}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

/** The total and the next button, stuck to the bottom of the screen on phones. */
function FareBar({ fare, count, total, children }: { fare: Fare; count: number; total: number; children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 -mx-6 flex items-center justify-between gap-4 border-t border-slate-200 bg-white px-6 py-4 sm:static sm:mx-0 sm:rounded-2xl sm:border">
      <div>
        <p className="text-xl font-semibold text-slate-900">{rupees(total)}</p>
        <p className="text-xs text-slate-500">
          {count} × {rupees(fare.total)} incl. reservation
        </p>
      </div>
      {children}
    </div>
  );
}

const METHODS = [
  { id: "upi", label: "UPI", icon: Smartphone },
  { id: "card", label: "Card", icon: CreditCard },
  { id: "netbanking", label: "Net banking", icon: Building2 },
] as const;

/**
 * A pretend payment screen. It never asks for card numbers, UPI IDs or bank logins:
 * choosing a method is just for show, and "Pay" only saves the booking.
 */
function MockPayment({
  total,
  paying,
  onPay,
  onBack,
  errorBox,
}: {
  total: number;
  paying: boolean;
  onPay: () => void;
  onBack: () => void;
  errorBox: React.ReactNode;
}) {
  const [method, setMethod] = useState<(typeof METHODS)[number]["id"]>("upi");
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex items-start gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <p>
          <span className="font-semibold">This is a demo payment.</span> RailSetu is a concept redesign and is not
          affiliated with IRCTC or Indian Railways. No money is taken, and you&apos;ll never be asked for card or UPI
          details.
        </p>
      </div>

      <h2 className="mt-6 font-semibold text-navy-900">Pay with</h2>
      <div role="radiogroup" aria-label="Payment method" className="mt-3 grid grid-cols-3 gap-3">
        {METHODS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={method === id}
            onClick={() => setMethod(id)}
            className={`flex flex-col items-center gap-2 rounded-xl border-2 px-3 py-4 text-sm font-medium ${
              method === id ? "border-navy-900 bg-navy-50 text-navy-900" : "border-slate-200 text-slate-600 hover:border-slate-300"
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden />
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {errorBox}
        <button type="button" onClick={onPay} disabled={paying} className={`w-full ${primaryButton}`}>
          {paying ? "Booking your ticket…" : `Pay ${rupees(total)}`}
        </button>
        <button type="button" onClick={onBack} disabled={paying} className="w-full text-sm font-medium text-navy-700 hover:underline">
          Back to review
        </button>
      </div>
    </section>
  );
}
