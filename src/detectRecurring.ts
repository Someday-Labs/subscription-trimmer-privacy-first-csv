import { cleanMerchant } from "./cleanMerchant";
import { findPriceIncrease } from "./priceIncrease";
import type { Cadence, Subscription, Transaction } from "./types";

const DAY = 86_400_000;
const days = (iso: string) => Date.parse(iso + "T00:00:00Z") / DAY;

/** Allowed gap (in days) between consecutive charges for each cadence. */
const WINDOWS: Record<Cadence, [number, number]> = {
  monthly: [26, 35],
  yearly: [350, 380],
};
const MIN_CHARGES: Record<Cadence, number> = { monthly: 3, yearly: 2 };
/** Consecutive charges may differ by at most this ratio (covers price rises and FX drift). */
const MAX_AMOUNT_RATIO = 1.5;
/** Share of gaps that must fall inside the cadence window. */
const MIN_GAP_SHARE = 0.75;

export function groupByMerchant(txs: Transaction[]): Map<string, Transaction[]> {
  const groups = new Map<string, Transaction[]>();
  for (const t of txs) {
    const key = cleanMerchant(t.description);
    const list = groups.get(key) ?? [];
    list.push(t);
    groups.set(key, list);
  }
  for (const list of groups.values()) list.sort((a, b) => a.date.localeCompare(b.date));
  return groups;
}

/** Returns the cadence of a date-sorted charge list, or null if it is not recurring. */
export function detectCadence(charges: Transaction[]): Cadence | null {
  if (charges.length < 2) return null;
  const gaps: number[] = [];
  for (let i = 1; i < charges.length; i++) gaps.push(days(charges[i].date) - days(charges[i - 1].date));
  for (const cadence of ["monthly", "yearly"] as Cadence[]) {
    if (charges.length < MIN_CHARGES[cadence]) continue;
    const [lo, hi] = WINDOWS[cadence];
    const inWindow = gaps.filter((g) => g >= lo && g <= hi).length;
    if (inWindow / gaps.length < MIN_GAP_SHARE) continue;
    let steady = true;
    for (let i = 1; i < charges.length; i++) {
      const a = charges[i - 1].amount;
      const b = charges[i].amount;
      if (Math.max(a, b) / Math.min(a, b) > MAX_AMOUNT_RATIO) steady = false;
    }
    if (steady) return cadence;
  }
  return null;
}

/** Find subscriptions (recurring monthly or yearly merchants) in a list of spend transactions. */
export function detectSubscriptions(txs: Transaction[]): Subscription[] {
  const subs: Subscription[] = [];
  for (const [merchant, charges] of groupByMerchant(txs)) {
    const cadence = detectCadence(charges);
    if (!cadence) continue;
    const last = charges[charges.length - 1];
    subs.push({
      merchant,
      cadence,
      amount: last.amount,
      lastCharge: last.date,
      yearlyCost: cadence === "monthly" ? round2(last.amount * 12) : last.amount,
      monthlyCost: cadence === "monthly" ? last.amount : round2(last.amount / 12),
      charges,
      priceIncrease: findPriceIncrease(charges),
    });
  }
  return subs.sort((a, b) => b.yearlyCost - a.yearlyCost);
}

export const round2 = (n: number) => Math.round(n * 100) / 100;
