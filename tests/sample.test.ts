import { describe, it, expect } from "vitest";
import usCsv from "../samples/sample-us.csv?raw";
import ukCsv from "../samples/sample-uk.csv?raw";
import { parseCsv } from "../src/parseCsv";
import { detectSubscriptions } from "../src/detectRecurring";

const load = (f: string) => detectSubscriptions(parseCsv(f === "sample-us.csv" ? usCsv : ukCsv).transactions);

describe("sample files", () => {
  it("US sample shows the expected subscriptions and no one-offs", () => {
    const subs = load("sample-us.csv");
    expect(subs.map((s) => s.merchant).sort()).toEqual(
      ["Amazon Prime", "Apple Bill Icloud", "Netflix", "Planet Fitness Club", "Spotify"].sort(),
    );
    const by = Object.fromEntries(subs.map((s) => [s.merchant, s]));
    expect(by["Netflix"]).toMatchObject({ cadence: "monthly", amount: 15.49, yearlyCost: 185.88, lastCharge: "2025-04-03" });
    expect(by["Amazon Prime"]).toMatchObject({ cadence: "yearly", yearlyCost: 139, lastCharge: "2025-03-14" });
    expect(by["Spotify"].priceIncrease).toMatchObject({ from: 10.99, to: 11.99 });
    expect(by["Netflix"].priceIncrease).toBeUndefined();
  });

  it("UK sample (dd/mm/yyyy, Money Out/In columns) works", () => {
    const subs = load("sample-uk.csv");
    expect(subs.map((s) => s.merchant).sort()).toEqual(["Disney Plus", "Puregym"]);
  });
});
