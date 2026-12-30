import { describe, it, expect } from "vitest";
import { parseCsv, parseAmount, parseDate, splitCsv } from "../src/parseCsv";

describe("splitCsv", () => {
  it("handles quotes, embedded commas and CRLF", () => {
    expect(splitCsv('a,"b,c","d""e"\r\n1,2,3\r\n')).toEqual([
      ["a", "b,c", 'd"e'],
      ["1", "2", "3"],
    ]);
  });
});

describe("parseAmount", () => {
  it("parses common formats", () => {
    expect(parseAmount("-£1,234.50")).toBe(-1234.5);
    expect(parseAmount("(12.00)")).toBe(-12);
    expect(parseAmount("$5")).toBe(5);
    expect(parseAmount("12,50")).toBe(12.5);
    expect(parseAmount("abc")).toBeNaN();
  });
});

describe("parseDate", () => {
  it("supports US, UK and ISO", () => {
    expect(parseDate("03/15/2025", "us")).toBe("2025-03-15");
    expect(parseDate("15/03/2025", "uk")).toBe("2025-03-15");
    expect(parseDate("2025-03-15", "us")).toBe("2025-03-15");
    expect(parseDate("31/02/2025", "uk")).toBeNull();
  });
});

describe("parseCsv", () => {
  it("detects UK dates from unambiguous rows and keeps spend only", () => {
    const csv = "Date,Description,Amount\n15/01/2025,NETFLIX,-9.99\n03/02/2025,SALARY,2000\n04/02/2025,SHOP,-5";
    const r = parseCsv(csv);
    expect(r.dateOrder).toBe("uk");
    expect(r.transactions).toEqual([
      { date: "2025-01-15", description: "NETFLIX", amount: 9.99 },
      { date: "2025-02-04", description: "SHOP", amount: 5 },
    ]);
  });

  it("detects US dates", () => {
    const r = parseCsv("Date,Description,Amount\n01/15/2025,X,-1\n02/03/2025,Y,-2");
    expect(r.dateOrder).toBe("us");
    expect(r.transactions[1].date).toBe("2025-02-03");
  });

  it("honours explicit date order for ambiguous dates", () => {
    const r = parseCsv("Date,Description,Amount\n02/03/2025,Y,-2", "uk");
    expect(r.transactions[0].date).toBe("2025-03-02");
  });

  it("maps debit/credit columns with reordered headers", () => {
    const csv = "Transaction Date;Details;Money In;Money Out\n2025-01-05;GYM;;29.00\n2025-01-06;REFUND;10.00;";
    const r = parseCsv(csv);
    expect(r.transactions).toEqual([{ date: "2025-01-05", description: "GYM", amount: 29 }]);
  });

  it("treats headerless files as date, description, amount", () => {
    const r = parseCsv("2025-01-05,SPOTIFY,10.99\n2025-02-05,SPOTIFY,10.99");
    expect(r.transactions).toHaveLength(2);
  });

  it("treats all-positive files as spend", () => {
    const r = parseCsv("Date,Description,Amount\n2025-01-05,A,3\n2025-01-06,B,4");
    expect(r.transactions).toHaveLength(2);
  });

  it("skips malformed rows", () => {
    const r = parseCsv("Date,Description,Amount\nnot a date,A,-3\n2025-01-06,B,-4");
    expect(r.transactions).toHaveLength(1);
    expect(r.skipped).toBe(1);
  });
});
