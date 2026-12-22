// Small style tables shared by the search results and train details pages.
import type { TrainType } from "@/lib/data/trains";
import type { Availability } from "@/lib/availability";

/** Letters for Train.runsOn (0 = Sunday … 6 = Saturday) */
export const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

/** Badge colours per train type */
export const TYPE_BADGE: Record<TrainType, string> = {
  Rajdhani: "bg-red-50 text-red-800",
  Shatabdi: "bg-sky-50 text-sky-800",
  "Vande Bharat": "bg-navy-50 text-navy-800",
  Superfast: "bg-slate-100 text-slate-700",
  Express: "bg-slate-100 text-slate-700",
};

/** Text colour per availability status */
export const STATUS_COLOR: Record<Availability["status"], string> = {
  AVL: "text-green-700",
  RAC: "text-amber-700",
  WL: "text-orange-700",
  REGRET: "text-slate-500",
};

/** What each status means, for a hover tooltip */
export const STATUS_HINT: Record<Availability["status"], string> = {
  AVL: "Confirmed seat",
  RAC: "Reservation Against Cancellation: you can board and share a berth until one frees up",
  WL: "Waitlisted: you get a seat only if others cancel",
  REGRET: "Fully booked, including the waitlist",
};
