import type { Subscription, Transaction } from "./types";

/** Increases smaller than this fraction (FX drift, rounding) are ignored. */
const MIN_INCREASE = 0.03;

/**
 * Returns the most recent increase between consecutive charges, or undefined.
 * Only increases (above MIN_INCREASE and at least 10 cents) count; decreases are ignored.
 */
export function findPriceIncrease(charges: Transaction[]): Subscription["priceIncrease"] {
  for (let i = charges.length - 1; i > 0; i--) {
    const from = charges[i - 1].amount;
    const to = charges[i].amount;
    if (to - from >= 0.1 && (to - from) / from > MIN_INCREASE) {
      return { from, to, date: charges[i].date };
    }
  }
  return undefined;
}
