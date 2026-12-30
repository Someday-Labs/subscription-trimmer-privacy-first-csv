import { describe, it, expect } from "vitest";
import { monthlySavings } from "../src/savings";
import type { Subscription } from "../src/types";

const sub = (merchant: string, monthlyCost: number): Subscription =>
  ({ merchant, monthlyCost, cadence: "monthly", amount: monthlyCost, yearlyCost: monthlyCost * 12, lastCharge: "", charges: [] }) as Subscription;

describe("monthlySavings", () => {
  it("sums cancelled subscriptions and drops when toggled back", () => {
    const subs = [sub("A", 10), sub("B", 5.5)];
    const cancelled = new Set<string>();
    expect(monthlySavings(subs, cancelled)).toBe(0);
    cancelled.add("A");
    cancelled.add("B");
    expect(monthlySavings(subs, cancelled)).toBe(15.5);
    cancelled.delete("A");
    expect(monthlySavings(subs, cancelled)).toBe(5.5);
  });
});
