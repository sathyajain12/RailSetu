import Link from "next/link";

/** Shown for any page that doesn't exist, and when a page calls notFound() (e.g. /train/99999). */
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-6 py-20 text-center">
      <p className="text-sm font-semibold text-saffron-600">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-navy-900 sm:text-3xl">This page isn’t on our route</h1>
      <p className="mt-3 text-slate-600">
        The page, train or ticket you were looking for doesn’t exist. Some pages, like live train
        tracking, are still being built.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="rounded-lg bg-navy-900 px-6 py-3 text-sm font-medium text-white hover:bg-navy-800">
          Search trains
        </Link>
        <Link
          href="/train"
          className="rounded-lg border border-navy-900 px-6 py-3 text-sm font-medium text-navy-900 hover:bg-navy-50"
        >
          All train schedules
        </Link>
      </div>
    </div>
  );
}
