import { describe, it, expect } from "vitest";
import { cleanMerchant } from "../src/cleanMerchant";

describe("cleanMerchant", () => {
  const cases: [string, string][] = [
    ["NETFLIX.COM 866-579-7172 CA", "Netflix"],
    ["SQ *BLUE BOTTLE COFFEE #1234", "Blue Bottle Coffee"],
    ["POS DEBIT SPOTIFY USA", "Spotify"],
    ["PAYPAL *DROPBOX 4029357733", "Dropbox"],
    ["DEBIT CARD PURCHASE PLANET FITNESS 0042 SPRINGFIELD", "Planet Fitness Springfield"],
    ["Card Payment to Amazon Prime", "Amazon Prime"],
    ["DIRECT DEBIT PUREGYM LTD", "Puregym"],
    ["TST* The Burger Place 5521", "The Burger Place"],
    ["12345", "Unknown"],
  ];
  it.each(cases)("%s -> %s", (raw, expected) => {
    expect(cleanMerchant(raw)).toBe(expected);
  });

  it("gives the same name for variants of one merchant", () => {
    expect(cleanMerchant("NETFLIX.COM 866-579-7172 CA")).toBe(cleanMerchant("Netflix.com 800-123-4567 CA"));
  });
});
