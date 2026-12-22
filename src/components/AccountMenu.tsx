"use client";

import { ChevronDown, LogOut, Ticket } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** The logged-in header button: your initial and first name, opening a small menu. */
export function AccountMenu({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // Close the menu on a click outside it, or on Escape.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function logOut() {
    setSigningOut(true);
    await createClient().auth.signOut();
    setOpen(false);
    setSigningOut(false);
    // Re-render the page without the login cookie. A page that needs a login (like
    // My Bookings) then sends you to /login by itself.
    router.refresh();
  }

  const firstName = name.split(" ")[0];

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-lg border border-slate-200 py-2 pr-3 pl-2 text-sm font-medium text-navy-900 hover:bg-slate-50"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-900 text-sm text-white">
          {firstName.charAt(0).toUpperCase()}
        </span>
        <span className="max-w-[8rem] truncate">{firstName}</span>
        <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lg"
        >
          <div className="px-3 py-2">
            <p className="truncate font-medium text-slate-900">{name}</p>
            <p className="truncate text-sm text-slate-500">{email}</p>
          </div>
          <hr className="my-1 border-slate-100" />
          <Link
            href="/bookings"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            <Ticket className="h-4 w-4" aria-hidden /> My bookings
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={logOut}
            disabled={signingOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" aria-hidden /> {signingOut ? "Logging out…" : "Log out"}
          </button>
        </div>
      )}
    </div>
  );
}
