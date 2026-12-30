import { describe, it, expect } from "vitest";
import { detectSubscriptions, detectCadence } from "../src/detectRecurring";
import type { Transaction } from "../src/types";

const tx = (date: string, description: string, amount: number): Transaction => ({ date, description, amount });

describe("detectSubscriptions", () => {
  it("detects monthly charges with date drift and different raw descriptions", () => {
    const subs = detectSubscriptions([
      tx("2025-01-03", "NETFLIX.COM 866-579-7172 CA", 15.49),
      tx("2025-02-05", "NETFLIX.COM 800-111-2222 CA", 15.49),
      tx("2025-03-04", "NETFLIX.COM 866-579-7172 CA", 15.49),
      tx("2025-04-02", "NETFLIX.COM 866-579-7172 CA", 15.49),
    ]);
    expect(subs).toHaveLength(1);
    expect(subs[0]).toMatchObject({
      merchant: "Netflix",
      cadence: "monthly",
      amount: 15.49,
      lastCharge: "2025-04-02",
      yearlyCost: 185.88,
    });
  });

  it("detects yearly charges: yearly cost equals the amount", () => {
    const subs = detectSubscriptions([tx("2024-03-10", "AMAZON PRIME", 139), tx("2025-03-11", "AMAZON PRIME", 139)]);
    expect(subs[0]).toMatchObject({ cadence: "yearly", yearlyCost: 139 });
  });

  it("tolerates small amount drift", () => {
    const subs = detectSubscriptions([
      tx("2025-01-10", "ICLOUD", 2.99),
      tx("2025-02-10", "ICLOUD", 3.02),
      tx("2025-03-10", "ICLOUD", 2.97),
    ]);
    expect(subs).toHaveLength(1);
  });

  it("ignores one-offs and irregular repeats", () => {
    const subs = detectSubscriptions([
      tx("2025-01-03", "STARBUCKS #12", 4.5),
      tx("2025-01-09", "STARBUCKS #99", 6.25),
      tx("2025-02-20", "STARBUCKS #12", 3.8),
      tx("2025-03-01", "IKEA", 120),
    ]);
    expect(subs).toEqual([]);
  });

  it("does not treat two monthly-spaced coffees as a subscription", () => {
    expect(detectCadence([tx("2025-01-01", "A", 5), tx("2025-02-01", "A", 5)])).toBeNull();
  });

  it("does not match monthly gaps with wildly varying amounts", () => {
    expect(
      detectCadence([tx("2025-01-01", "A", 5), tx("2025-02-01", "A", 50), tx("2025-03-01", "A", 7)]),
    ).toBeNull();
  });
});
