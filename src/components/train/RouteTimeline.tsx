import { getStation } from "@/lib/data/stations";
import type { Train } from "@/lib/data/trains";
import { toMinutes } from "@/lib/dates";

/** How long the train waits at a stop: arrives 03:10, leaves 03:15 → "5 min". */
function haltText(arrival: string | null, departure: string | null) {
  if (!arrival || !departure) return "";
  let mins = toMinutes(departure) - toMinutes(arrival);
  if (mins < 0) mins += 24 * 60; // arrives 23:58, leaves 00:03
  return `${mins} min`;
}

/**
 * The small line under a station name, e.g. "You board here · Halt 5 min · Day 2 · 919 km".
 * Empty notes are skipped, so the " · " separators only ever sit between real words.
 */
function StopNotes({ highlight, always, phoneOnly }: { highlight: string; always: string[]; phoneOnly: string[] }) {
  const notes = [
    ...(highlight ? [{ text: highlight, className: "font-medium text-saffron-600" }] : []),
    ...always.filter(Boolean).map((text) => ({ text, className: "" })),
    ...phoneOnly.filter(Boolean).map((text) => ({ text, className: "sm:hidden" })),
  ];
  return (
    <div className="text-xs text-slate-500">
      {notes.map((note, i) => (
        <span key={note.text} className={note.className}>
          {/* The separator goes before every note except the first one shown. On wider
              screens the phone-only notes vanish, so they carry their separator with them. */}
          {i > 0 && " · "}
          {note.text}
        </span>
      ))}
    </div>
  );
}

type Props = {
  train: Train;
  /** The stretch the traveller cares about (where they board and get off), if known */
  fromIdx?: number;
  toIdx?: number;
};

/** Every stop on the route, top to bottom, with the traveller's part highlighted. */
export function RouteTimeline({ train, fromIdx, toIdx }: Props) {
  const hasSegment = fromIdx !== undefined && toIdx !== undefined;
  const last = train.stops.length - 1;

  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      {/* Column headings (the rows below use the same grid) */}
      <div className="grid grid-cols-[1fr_3rem_3rem] gap-3 border-b border-slate-200 px-5 py-3 text-xs font-medium text-slate-500 sm:grid-cols-[1fr_5rem_5rem_4rem_4rem_5rem]">
        <span className="pl-8">Station</span>
        <span>Arrives</span>
        <span>Departs</span>
        <span className="hidden sm:block">Halt</span>
        <span className="hidden sm:block">Day</span>
        <span className="hidden text-right sm:block">Distance</span>
      </div>

      <ol>
        {train.stops.map(([code, arr, dep, day, km], i) => {
          const station = getStation(code);
          const inTrip = hasSegment && i >= fromIdx && i <= toIdx;
          const dim = hasSegment && !inTrip; // stops outside the traveller's part are greyed
          const isBoard = hasSegment && i === fromIdx;
          const isAlight = hasSegment && i === toIdx;

          return (
            <li
              key={code}
              className={`relative grid grid-cols-[1fr_3rem_3rem] items-center gap-3 px-5 py-3 sm:grid-cols-[1fr_5rem_5rem_4rem_4rem_5rem] ${
                inTrip ? "bg-navy-50/60" : ""
              }`}
            >
              {/* The vertical line and dot on the left */}
              <span aria-hidden className="absolute top-0 bottom-0 left-[1.95rem] flex w-3 flex-col items-center">
                <span className={`w-0.5 flex-1 ${i === 0 ? "bg-transparent" : inTrip && i !== fromIdx ? "bg-navy-700" : "bg-slate-200"}`} />
                <span
                  className={`h-3 w-3 shrink-0 rounded-full border-2 ${
                    isBoard || isAlight
                      ? "border-saffron-500 bg-saffron-500"
                      : inTrip
                        ? "border-navy-700 bg-white"
                        : "border-slate-300 bg-white"
                  }`}
                />
                <span className={`w-0.5 flex-1 ${i === last ? "bg-transparent" : inTrip && i !== toIdx ? "bg-navy-700" : "bg-slate-200"}`} />
              </span>

              <div className={`min-w-0 pl-8 ${dim ? "text-slate-400" : ""}`}>
                {/* Phones: long names wrap onto a second line. Wider screens: one line. */}
                <div className={`font-medium sm:truncate ${dim ? "" : "text-slate-900"}`}>
                  {station?.name ?? code} <span className="font-normal text-slate-500">({code})</span>
                </div>
                <StopNotes
                  highlight={isBoard ? "You board here" : isAlight ? "You get off here" : ""}
                  always={[i === 0 ? "Starts here" : "", i === last ? "Ends here" : ""]}
                  // On phones the halt/day/distance columns are hidden, so they go in this line instead
                  phoneOnly={[
                    i !== 0 && i !== last && haltText(arr, dep) ? `Halt ${haltText(arr, dep)}` : "",
                    `Day ${day}`,
                    `${km} km`,
                  ]}
                />
              </div>
              <span className={`text-sm tabular-nums ${dim ? "text-slate-400" : "text-slate-900"}`}>{arr ?? "—"}</span>
              <span className={`text-sm tabular-nums ${dim ? "text-slate-400" : "text-slate-900"}`}>{dep ?? "—"}</span>
              <span className="hidden text-sm text-slate-500 sm:block">{haltText(arr, dep) || "—"}</span>
              <span className="hidden text-sm text-slate-500 sm:block">Day {day}</span>
              <span className="hidden text-right text-sm text-slate-500 tabular-nums sm:block">{km} km</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
