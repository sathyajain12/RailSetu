import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

/**
 * Where Google sends people back after they choose their account.
 *
 *   Google → Supabase → /auth/callback?code=…&next=/bookings → /bookings, logged in
 *
 * `code` is a one-time ticket. Swapping it for a login session sets the login cookie,
 * just like typing the emailed code does.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }

  // No code (they pressed Cancel on Google's screen) or it didn't work: back to login
  // with a message.
  const loginUrl = new URL("/login", origin);
  loginUrl.searchParams.set("error", "google");
  if (next !== "/") loginUrl.searchParams.set("next", next);
  return NextResponse.redirect(loginUrl);
}
