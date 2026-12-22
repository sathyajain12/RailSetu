import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

// Next.js 16 runs this file before every matching request (it was called "middleware" before).
// All it does is keep the visitor's Supabase login fresh: see lib/supabase/proxy.ts.
export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    // Every path except static files and images, which never need a login check.
    "/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
