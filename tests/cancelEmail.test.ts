import { describe, it, expect } from "vitest";
import { buildCancelEmail } from "../src/cancelEmail";
import type { Subscription } from "../src/types";

describe("buildCancelEmail", () => {
  it("includes merchant, last charge date and amount, and name/email placeholders", () => {
    const text = buildCancelEmail({
      merchant: "Planet Fitness",
      cadence: "monthly",
      amount: 24.99,
      lastCharge: "2025-06-01",
    } as Subscription);
    expect(text).toContain("Planet Fitness");
    expect(text).toContain("24.99");
    expect(text).toContain("2025-06-01");
    expect(text).toContain("[YOUR NAME]");
    expect(text).toContain("[YOUR ACCOUNT EMAIL]");
  });
});
