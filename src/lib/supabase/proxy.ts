import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, isSupabaseConfigured } from "./env";

/**
 * Runs before every page (called from src/proxy.ts). A login lasts about an hour; this checks
 * the visitor's login cookie and, if it's close to expiring, swaps it for a fresh one, so
 * people aren't logged out in the middle of booking.
 *
 * Unlike Supabase's example, it doesn't send logged-out visitors to /login: searching and
 * train pages are public. Pages that need a login (like My Bookings) check for themselves.
 */
export async function updateSession(request: NextRequest) {
  // Before .env.local is set up, do nothing, so the rest of the site still works.
  if (!isSupabaseConfigured) return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        // Put the refreshed cookies on the request (so the page sees them) and on the
        // response (so the browser stores them).
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        // Headers that stop a CDN from caching one person's login and serving it to someone else
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Supabase's warning: don't put any code between creating the client and this call, and
  // don't remove it. It is what triggers the refresh above; without it people get logged out.
  await supabase.auth.getClaims();

  // Must return this exact response object, or the refreshed cookies are lost.
  return response;
}
