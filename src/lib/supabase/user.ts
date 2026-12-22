import { io } from "next/cache";
import { createClient } from "./server";
import { isSupabaseConfigured } from "./env";

export type CurrentUser = {
  id: string;
  email: string;
  /** The name they gave at sign-up, or the start of their email if there isn't one. */
  name: string;
};

/**
 * The logged-in visitor, or null if nobody is logged in. For Server Components only.
 *
 * It uses getClaims(), which checks the login token's signature. (getSession() would just
 * trust whatever the cookie says, and anyone can edit their own cookies.)
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  if (!isSupabaseConfigured) return null;

  // getClaims() reads the clock (to check the login hasn't expired). With this project's
  // `cacheComponents`, reading the time while a page is built ahead of time is an error;
  // io() says "work this out per visit instead".
  await io();

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data) return null;

  const claims = data.claims;
  const email = typeof claims.email === "string" ? claims.email : "";
  // Email sign-ups store `name`; Google accounts store `name` and `full_name`.
  const metaName = claims.user_metadata?.name ?? claims.user_metadata?.full_name;
  const name = typeof metaName === "string" && metaName.trim() ? metaName.trim() : email.split("@")[0];

  return { id: claims.sub, email, name };
}
