import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * Make a new one for every request (it's cheap): it reads the logged-in user from that
 * request's cookies, so it must never be shared between visitors.
 */
export async function createClient() {
  // Supabase reads the clock (to check whether the login has expired). With this project's
  // `cacheComponents`, reading the time while a page is built ahead of time is an error;
  // io() says "do this per visit instead". Outside that build step it does nothing.
  await io();
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components aren't allowed to set cookies. That's fine here: src/proxy.ts
          // refreshes the login session on every request instead.
        }
      },
    },
  });
}
