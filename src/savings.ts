import { round2 } from "./detectRecurring";
import type { Subscription } from "./types";

/** Monthly savings from the subscriptions marked Cancel (yearly ones count as amount/12). */
export function monthlySavings(subs: Subscription[], cancelled: Set<string>): number {
  return round2(subs.filter((s) => cancelled.has(s.merchant)).reduce((sum, s) => sum + s.monthlyCost, 0));
}
