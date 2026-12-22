"use client";

import { Printer } from "lucide-react";

/** Opens the browser's print dialog, which also offers "Save as PDF". */
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
    >
      <Printer className="h-4 w-4" aria-hidden /> Print or save as PDF
    </button>
  );
}
