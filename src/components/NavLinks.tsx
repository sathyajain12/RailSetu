"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  // `match`: the URL paths where this link counts as the current page
  { href: "/", label: "Book Tickets", match: ["/", "/search", "/train", "/book", "/ticket"] },
  { href: "/pnr", label: "PNR Status", match: ["/pnr"] },
  { href: "/track", label: "Track Train", match: ["/track"] },
  { href: "/bookings", label: "My Bookings", match: ["/bookings"] },
];

function isActive(pathname: string, match: string[]) {
  // A whole path segment must match: "/book" covers "/book/12951" but not "/bookings".
  return match.some((m) => (m === "/" ? pathname === "/" : pathname === m || pathname.startsWith(`${m}/`)));
}

function Links({ pathname }: { pathname: string | null }) {
  return (
    // On small screens the nav drops to its own row under the logo and can scroll sideways.
    <nav className="order-last -mx-6 flex w-full gap-8 overflow-x-auto px-6 md:order-none md:mx-0 md:w-auto md:px-0">
      {LINKS.map((link) => {
        const active = pathname !== null && isActive(pathname, link.match);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 border-b-2 py-3 text-sm whitespace-nowrap ${
              active
                ? "border-navy-900 font-medium text-navy-900"
                : "border-transparent text-slate-600 hover:text-navy-900"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** The nav links, with the current page underlined. */
export function NavLinks() {
  return <Links pathname={usePathname()} />;
}

/** Same links with nothing underlined: shown while the current URL isn't known yet. */
export function NavLinksStatic() {
  return <Links pathname={null} />;
}
