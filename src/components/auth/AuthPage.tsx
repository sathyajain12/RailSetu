import { redirect } from "next/navigation";
import { Suspense } from "react";
import { safeNextPath } from "@/lib/safe-next";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/user";
import { AuthForm } from "./AuthForm";
import { GoogleButton } from "./GoogleButton";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const TEXT = {
  login: { title: "Log in", intro: "No password needed: use Google, or we'll email you a code." },
  signup: { title: "Create your account", intro: "Book faster and keep all your tickets in one place." },
};

/** The shared /login and /signup page: a heading and the form, centred in a card. */
export function AuthPage({ mode, searchParams }: { mode: "login" | "signup"; searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-md px-6 py-12 sm:py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-semibold text-navy-900">{TEXT[mode].title}</h1>
        <p className="mt-1 mb-6 text-slate-600">{TEXT[mode].intro}</p>
        {/* Reading the URL and the login cookie happen per visit, so they sit inside <Suspense>. */}
        <Suspense fallback={<div className="h-56" />}>
          <AuthBody mode={mode} searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function AuthBody({ mode, searchParams }: { mode: "login" | "signup"; searchParams: SearchParams }) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  // /auth/callback sends people back here with ?error=google if Google sign-in didn't finish.
  const googleFailed = params.error === "google";

  if (!isSupabaseConfigured) {
    return (
      <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Login isn&apos;t set up on this copy of the site yet (the Supabase keys are missing from .env.local).
      </p>
    );
  }

  // Already logged in? Skip the form. redirect() works by throwing, so nothing after it runs.
  if (await getCurrentUser()) redirect(next);

  return (
    <div className="space-y-6">
      {googleFailed && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          Google sign-in didn&apos;t finish. Try again, or use an email code instead.
        </p>
      )}
      <GoogleButton next={next} />
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <hr className="flex-1 border-slate-200" />
        or use your email
        <hr className="flex-1 border-slate-200" />
      </div>
      <AuthForm mode={mode} next={next} />
    </div>
  );
}
