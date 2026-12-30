import { describe, it, expect } from "vitest";
import { findPriceIncrease } from "../src/priceIncrease";
import { detectSubscriptions } from "../src/detectRecurring";
import type { Transaction } from "../src/types";

const tx = (date: string, amount: number): Transaction => ({ date, description: "SPOTIFY", amount });

describe("findPriceIncrease", () => {
  it("flags an increase between consecutive charges", () => {
    expect(findPriceIncrease([tx("2025-01-01", 9.99), tx("2025-02-01", 9.99), tx("2025-03-01", 11.99)])).toEqual({
      from: 9.99,
      to: 11.99,
      date: "2025-03-01",
    });
  });

  it("returns the most recent increase", () => {
    const r = findPriceIncrease([tx("2025-01-01", 5), tx("2025-02-01", 6), tx("2025-03-01", 8)]);
    expect(r).toMatchObject({ from: 6, to: 8 });
  });

  it("ignores tiny drift and decreases", () => {
    expect(findPriceIncrease([tx("2025-01-01", 10), tx("2025-02-01", 10.05), tx("2025-03-01", 10.01)])).toBeUndefined();
    expect(findPriceIncrease([tx("2025-01-01", 12), tx("2025-02-01", 9)])).toBeUndefined();
  });

  it("is attached to detected subscriptions", () => {
    const subs = detectSubscriptions([tx("2025-01-05", 9.99), tx("2025-02-05", 9.99), tx("2025-03-05", 11.99)]);
    expect(subs[0].priceIncrease).toMatchObject({ from: 9.99, to: 11.99 });
    expect(subs[0].amount).toBe(11.99);
  });
});
