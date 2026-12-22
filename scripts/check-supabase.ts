// Checks that the app can reach your Supabase project and that the setup worked.
//
//   npm run db:check
//
// It connects exactly like a logged-out visitor would (with the publishable key), so it also
// proves the security rules: the timetable should be readable, bookings should not.

import { createClient } from "@supabase/supabase-js";
import { STATIONS } from "../src/lib/data/stations";
import { TRAINS } from "../src/lib/data/trains";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  console.error(
    "✗ .env.local is missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
  );
  process.exit(1);
}

const supabase = createClient(url, key);
let ok = true;

async function count(table: string) {
  const { count, error } = await supabase
    .from(table)
    .select("*", { count: "exact", head: true });
  return { count: count ?? 0, error };
}

function report(pass: boolean, message: string) {
  console.log(`${pass ? "✓" : "✗"} ${message}`);
  if (!pass) ok = false;
}

// The checks live in a function because this project's scripts can't use `await` at the top level.
async function main() {
  const expectedStops = TRAINS.reduce((n, t) => n + t.stops.length, 0);
  for (const [table, expected] of [
    ["stations", STATIONS.length],
    ["trains", TRAINS.length],
    ["train_stops", expectedStops],
  ] as const) {
    const { count: n, error } = await count(table);
    if (error) report(false, `${table}: ${error.message}`);
    else report(n === expected, `${table}: ${n} rows (expected ${expected})`);
  }

  // Logged out, personal tables must come back empty (RLS hides every row).
  for (const table of ["profiles", "passengers", "bookings"]) {
    const { data, error } = await supabase.from(table).select("*").limit(1);
    if (error) report(false, `${table}: ${error.message}`);
    else report(data.length === 0, `${table}: hidden from logged-out visitors`);
  }

  console.log(
    ok
      ? "\nAll good: Supabase is set up."
      : "\nSomething's not right: see the ✗ lines above.",
  );
  process.exit(ok ? 0 : 1);
}

main();
