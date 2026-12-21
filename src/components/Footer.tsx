const FOOTER_LINKS = ["About", "Help", "Refund rules", "Terms", "Privacy"];

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-6 text-sm text-slate-600 md:flex-row md:items-center md:justify-between">
        <nav className="flex flex-wrap gap-x-6 gap-y-2">
          {/* These pages don't exist yet, so the links go nowhere for now. */}
          {FOOTER_LINKS.map((label) => (
            <a key={label} href="#" className="hover:text-navy-900">
              {label}
            </a>
          ))}
        </nav>
        {/* Required by the project's ground rules: shown on every page. */}
        <p>RailSetu is a concept redesign and is not affiliated with IRCTC or Indian Railways.</p>
      </div>
    </footer>
  );
}
