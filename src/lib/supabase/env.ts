// The two values that connect the app to your Supabase project. They come from .env.local
// (on your computer) or Vercel's environment variables (when deployed).
//
// Both are safe to send to the browser: the publishable key only allows what Row Level
// Security lets through. The secret key must NEVER go in a NEXT_PUBLIC_ variable.

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** False until .env.local is filled in: lets the site keep working before Supabase is set up. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
