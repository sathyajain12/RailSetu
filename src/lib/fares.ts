import type { ClassCode, TrainType } from "./data/trains";

// Simulated fares (approximate, not real IRCTC prices):
//   base fare   = distance × class rate per km × train-type premium, rounded UP to the next ₹5
//   total fare  = base fare + reservation charge

/** ₹ per km for each class (from the project plan) */
export const RATE_PER_KM: Record<ClassCode, number> = {
  "1A": 2.9,
  "2A": 1.75,
  "3A": 1.2,
  SL: 0.45,
  EC: 2.1,
  CC: 1.0,
  "2S": 0.3,
};

/** Fixed ₹ added once per ticket, per class */
export const RESERVATION_CHARGE: Record<ClassCode, number> = {
  "1A": 60,
  "2A": 50,
  "3A": 40,
  SL: 20,
  EC: 60,
  CC: 40,
  "2S": 15,
};

/** Multiplier on the base fare. Premium trains cost more (meals included, faster). */
export const TYPE_PREMIUM: Record<TrainType, number> = {
  Rajdhani: 1.2,
  Shatabdi: 1.15,
  "Vande Bharat": 1.3,
  Superfast: 1.0,
  Express: 1.0,
};

/** The fare split into parts, so the train details page can show a breakdown. */
export type Fare = {
  baseFare: number;
  reservationCharge: number;
  total: number;
};

/** 672.48 → 675, 680 → 680. Rounds UP to the next multiple of 5. */
export function roundUpTo5(amount: number): number {
  return Math.ceil(amount / 5) * 5;
  
}

/** Fare for one passenger. */
export function getFare(distanceKm: number, cls: ClassCode, type: TrainType): Fare {
  const baseFare = roundUpTo5(distanceKm * RATE_PER_KM[cls] * TYPE_PREMIUM[type]);
  const reservationCharge = RESERVATION_CHARGE[cls];
  const total = baseFare + reservationCharge;
  return { baseFare, reservationCharge, total };
}
