"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup";

/** Supabase lets one email ask for a new code only once a minute. */
const RESEND_WAIT_SECONDS = 60;

/** Supabase's error codes, turned into plain language. */
function friendlyError(code: string | undefined, fallback: string, mode: Mode): string {
  switch (code) {
    case "otp_disabled":
    case "user_not_found":
    case "signup_disabled":
      return mode === "login" ? "NO_ACCOUNT" : "Sign-ups are switched off right now.";
    case "otp_expired":
      return "That code is wrong or has expired. Check the latest email, or send a new code.";
    case "over_email_send_rate_limit":
      return "Too many emails have been sent in the last hour. Please wait a while and try again.";
    case "over_request_rate_limit":
      return "Too many tries. Please wait a minute and try again.";
    case "email_address_invalid":
      return "That email address doesn't look right.";
    default:
      return fallback;
  }
}

/**
 * Passwordless login in two steps on one screen:
 *   1. Type your email (and name, for a new account). Supabase emails a code.
 *   2. Type the code. You're logged in.
 *
 * Login and sign-up differ only in step 1: sign-up also asks for a name, and login refuses
 * emails that have no account (so a typo doesn't silently create a second account).
 */
export function AuthForm({ mode, next }: { mode: Mode; next: string }) {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  // Count the resend timer down once a second while it's above 0.
  useEffect(() => {
    if (resendIn <= 0) return;
    const id = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [resendIn]);

  async function sendCode() {
    setBusy(true);
    setError(null);
    const { error } = await createClient().auth.signInWithOtp({
      email: email.trim(),
      options: {
        // false on the login page: "no account with this email" instead of making one.
        shouldCreateUser: mode === "signup",
        // Saved on the new account; the database copies it into `profiles.name`.
        data: mode === "signup" ? { name: name.trim() } : undefined,
      },
    });
    setBusy(false);
    if (error) {
      setError(friendlyError(error.code, error.message, mode));
      return false;
    }
    setResendIn(RESEND_WAIT_SECONDS);
    return true;
  }

  async function onSubmitEmail(e: FormEvent) {
    e.preventDefault();
    if (mode === "signup" && !name.trim()) return setError("Please enter your name.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Please enter a valid email address.");
    if (await sendCode()) {
      setCode("");
      setStep("code");
    }
  }

  async function onSubmitCode(e: FormEvent) {
    e.preventDefault();
    if (code.length < 6) return setError("Enter the code from the email.");
    setBusy(true);
    setError(null);
    const { error } = await createClient().auth.verifyOtp({ email: email.trim(), token: code, type: "email" });
    if (error) {
      setBusy(false);
      setError(friendlyError(error.code, error.message, mode));
      return;
    }
    // Logged in: the login cookie is now set. replace() so "Back" doesn't return to the
    // code screen, and refresh() so the header re-reads the cookie and shows your name.
    router.replace(next);
    router.refresh();
  }

  const inputClass =
    "mt-1 w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-navy-700 focus:ring-2 focus:ring-navy-100";
  const buttonClass =
    "w-full rounded-lg bg-navy-900 px-6 py-3 text-sm font-medium text-white hover:bg-navy-800 disabled:cursor-wait disabled:opacity-60";
  const otherPage = mode === "login" ? "/signup" : "/login";
  const otherHref = next === "/" ? otherPage : `${otherPage}?next=${encodeURIComponent(next)}`;

  const errorBox = error && (
    <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
      {error === "NO_ACCOUNT" ? (
        <>
          There&apos;s no account with this email yet.{" "}
          <Link href={otherHref} className="font-medium underline">
            Create one
          </Link>
          , or check the address for typos.
        </>
      ) : (
        error
      )}
    </p>
  );

  if (step === "code") {
    return (
      <form onSubmit={onSubmitCode} className="space-y-5" noValidate>
        <p className="text-slate-600">
          We sent a code to <span className="font-medium text-slate-900">{email.trim()}</span>. It can take a
          minute to arrive; check your spam folder too.
        </p>
        <label className="block text-sm font-medium text-slate-700">
          Code from the email
          <input
            className={`${inputClass} text-center text-2xl tracking-[0.4em]`}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 10))}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            aria-describedby="code-help"
          />
        </label>
        {errorBox}
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? "Checking…" : mode === "login" ? "Log in" : "Create account"}
        </button>
        <div id="code-help" className="flex flex-wrap justify-between gap-2 text-sm">
          <button
            type="button"
            onClick={() => {
              setStep("email");
              setError(null);
            }}
            className="text-navy-700 hover:underline"
          >
            Use a different email
          </button>
          <button
            type="button"
            onClick={sendCode}
            disabled={busy || resendIn > 0}
            className="text-navy-700 hover:underline disabled:text-slate-400 disabled:no-underline"
          >
            {resendIn > 0 ? `Send a new code in ${resendIn}s` : "Send a new code"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={onSubmitEmail} className="space-y-5" noValidate>
      {mode === "signup" && (
        <label className="block text-sm font-medium text-slate-700">
          Your name
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            autoFocus
          />
        </label>
      )}
      <label className="block text-sm font-medium text-slate-700">
        Email
        <input
          className={inputClass}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          autoFocus={mode === "login"}
        />
      </label>
      {errorBox}
      <button type="submit" disabled={busy} className={buttonClass}>
        {busy ? "Sending code…" : "Email me a code"}
      </button>
      <p className="text-center text-sm text-slate-600">
        {mode === "login" ? "New to RailSetu? " : "Already have an account? "}
        <Link href={otherHref} className="font-medium text-navy-700 hover:underline">
          {mode === "login" ? "Create an account" : "Log in"}
        </Link>
      </p>
    </form>
  );
}
