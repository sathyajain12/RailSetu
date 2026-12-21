import Image from "next/image";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ChartColumnBig,
  CircleX,
  Clock,
  Columns3,
  LocateFixed,
  LockKeyhole,
  Ticket,
  Wallet,
} from "lucide-react";
import { ParallaxBackground } from "@/components/ParallaxBackground";
import { SearchForm } from "@/components/SearchForm";
import { RecentSearches } from "@/components/RecentSearches";

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Columns3,
    title: "All classes, one view",
    text: "Compare 1A, 2A, 3A, and Sleeper fares and seats side by side without extra clicks.",
  },
  {
    icon: ChartColumnBig,
    title: "Waitlist chances",
    text: "See clear confirmation percentages based on past route trends before you pay.",
  },
  {
    icon: LockKeyhole,
    title: "No surprise logouts",
    text: "Your passenger form stays saved for 15 minutes so you never lose your progress.",
  },
  {
    icon: Wallet,
    title: "Clear refunds",
    text: "Track every step from cancellation to bank credit with exact dates and amounts.",
  },
];

const QUICK_SERVICES: { icon: LucideIcon; title: string; text: string; href: string }[] = [
  { icon: Ticket, title: "PNR status", text: "Check berth confirmation", href: "/pnr" },
  { icon: LocateFixed, title: "Live train status", text: "Track delays and platforms", href: "/track" },
  { icon: Clock, title: "Train schedule", text: "View all stops and timings", href: "/train" },
  { icon: CircleX, title: "Cancel ticket", text: "Instant refund calculation", href: "/bookings" },
];

export default function HomePage() {
  return (
    <>
      {/* Hero: the train photo. Extra space at the bottom so the search card can overlap it. */}
      <section className="relative overflow-hidden bg-navy-900 pb-24 text-white">
        {/*
          `fill` stretches the photo over the whole section; `object-cover` crops instead of
          squashing it. The photo is already dark navy on its left, which is where the text sits.
          It's the first thing people see, so load it straight away (not lazily).
          ParallaxBackground makes it drift slowly as the page scrolls.
        */}
        <ParallaxBackground>
          <Image
            src="/images/hero-vande-bharat.jpg"
            alt=""
            fill
            sizes="100vw"
            loading="eager"
            fetchPriority="high"
            className="object-cover object-[70%_center]"
          />
        </ParallaxBackground>
        {/* On narrow screens the train sits behind the text, so darken it there for readability. */}
        <div className="absolute inset-0 bg-gradient-to-r from-navy-900/95 via-navy-900/80 to-navy-900/30 md:hidden" />

        <div className="relative mx-auto max-w-6xl px-6 pt-16 pb-16 sm:pt-20 lg:pb-24">
          <h1 className="max-w-xl text-3xl font-bold tracking-tight sm:text-5xl">
            Book train tickets without the wait.
          </h1>
          <p className="mt-4 max-w-md text-base text-navy-100 sm:text-lg">
            Check every class at once, see your waitlist chances, and book in under two minutes.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6">
        {/* -mt-12 pulls the card 48px up, over the bottom of the navy hero */}
        <div className="relative -mt-12">
          <SearchForm />
        </div>

        <RecentSearches />

        <section aria-label="Why RailSetu" className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-slate-200 bg-white p-6">
              <Icon size={22} className="text-navy-900" />
              <h2 className="mt-4 text-lg font-semibold text-slate-900">{title}</h2>
              <p className="mt-2 text-base leading-relaxed text-slate-600">{text}</p>
            </div>
          ))}
        </section>

        <section className="mt-12 mb-12">
          <h2 className="text-2xl font-semibold text-slate-900">Quick services</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {QUICK_SERVICES.map(({ icon: Icon, title, text, href }) => (
              <Link
                key={title}
                href={href}
                className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-4 hover:border-navy-900"
              >
                <Icon size={22} className="shrink-0 text-navy-900" />
                <div>
                  <div className="font-semibold text-slate-900">{title}</div>
                  <div className="text-sm text-slate-600">{text}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
