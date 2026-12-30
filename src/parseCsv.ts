import type { Transaction } from "./types";

export type DateOrder = "auto" | "us" | "uk";

/** Split CSV text into rows of cells. Handles quotes, escaped quotes, CRLF and ; or , delimiters. */
export function splitCsv(text: string): string[][] {
  text = text.replace(/^﻿/, "");
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const delim =
    (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else inQuotes = false;
      } else cell += c;
    } else if (c === '"') inQuotes = true;
    else if (c === delim) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((x) => x.trim() !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== "")) rows.push(row);
  return rows;
}

/** Parse "1,234.56", "(12.00)", "-£12.00", "$ 5" into a number; NaN if not numeric. */
export function parseAmount(raw: string): number {
  let s = raw.trim();
  if (!s) return NaN;
  let neg = false;
  if (/^\(.*\)$/.test(s)) {
    neg = true;
    s = s.slice(1, -1);
  }
  if (s.includes("-")) neg = true;
  s = s.replace(/[^0-9.,]/g, "");
  // 1.234,56 (European) vs 1,234.56
  if (/,\d{1,2}$/.test(s) && !/\.\d{1,2}$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else s = s.replace(/,/g, "");
  const n = parseFloat(s);
  if (isNaN(n)) return NaN;
  return neg ? -n : n;
}

const pad = (n: number) => String(n).padStart(2, "0");

function validIso(y: number, m: number, d: number): string | null {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCMonth() !== m - 1) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** Look at all date strings and decide whether day or month comes first in non-ISO dates. */
export function detectDateOrder(dates: string[]): "us" | "uk" {
  let usEvidence = 0;
  let ukEvidence = 0;
  for (const d of dates) {
    const m = d.trim().match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})/);
    if (!m) continue;
    if (+m[1] > 12) ukEvidence++;
    if (+m[2] > 12) usEvidence++;
  }
  return ukEvidence > usEvidence ? "uk" : "us"; // ambiguous defaults to US
}

export function parseDate(raw: string, order: "us" | "uk"): string | null {
  const s = raw.trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return validIso(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})/);
  if (!m) return null;
  let y = +m[3];
  if (y < 100) y += 2000;
  const [a, b] = [+m[1], +m[2]];
  return order === "uk" ? validIso(y, b, a) : validIso(y, a, b);
}

const find = (headers: string[], re: RegExp) => headers.findIndex((h) => re.test(h));

export interface ParseResult {
  transactions: Transaction[];
  skipped: number;
  dateOrder: "us" | "uk";
}

/**
 * Parse a bank CSV into spend transactions. Header names are matched loosely
 * (date, description/memo/details/payee, amount or debit/credit).
 * Without a recognisable header row, columns are assumed to be date, description, amount.
 */
export function parseCsv(text: string, dateOrder: DateOrder = "auto"): ParseResult {
  const rows = splitCsv(text);
  if (rows.length === 0) return { transactions: [], skipped: 0, dateOrder: "us" };

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  let dateIdx = find(headers, /date/);
  const hasHeader = dateIdx >= 0 || headers.some((h) => /desc|amount|memo|payee|details|debit/.test(h));
  let descIdx = find(headers, /desc|memo|detail|payee|narrative|merchant|name|reference/);
  let amountIdx = find(headers, /^(amount|value|transaction amount)/);
  const debitIdx = find(headers, /debit|money out|paid out|withdrawal/);
  const creditIdx = find(headers, /credit|money in|paid in|deposit/);

  let body = rows;
  if (hasHeader) body = rows.slice(1);
  else {
    dateIdx = 0;
    descIdx = 1;
    amountIdx = 2;
  }
  if (dateIdx < 0) dateIdx = 0;
  if (descIdx < 0) descIdx = rows[0].findIndex((_, i) => i !== dateIdx && i !== amountIdx && i !== debitIdx && i !== creditIdx);
  if (amountIdx < 0 && debitIdx < 0) amountIdx = rows[0].length - 1;

  const order =
    dateOrder === "auto" ? detectDateOrder(body.map((r) => r[dateIdx] ?? "")) : dateOrder;

  // Signed amounts: negative = spend. If a file has no negatives, assume positives are spend.
  const parsed: { date: string; description: string; signed: number }[] = [];
  let skipped = 0;
  for (const r of body) {
    const date = parseDate(r[dateIdx] ?? "", order);
    let signed = NaN;
    if (debitIdx >= 0 && amountIdx < 0) {
      const debit = parseAmount(r[debitIdx] ?? "");
      const credit = creditIdx >= 0 ? parseAmount(r[creditIdx] ?? "") : NaN;
      if (!isNaN(debit) && debit !== 0) signed = -Math.abs(debit);
      else if (!isNaN(credit) && credit !== 0) signed = Math.abs(credit);
    } else signed = parseAmount(r[amountIdx] ?? "");
    const description = (r[descIdx] ?? "").trim();
    if (!date || isNaN(signed) || !description) {
      skipped++;
      continue;
    }
    parsed.push({ date, description, signed });
  }

  const hasNegatives = parsed.some((p) => p.signed < 0);
  const transactions: Transaction[] = [];
  for (const p of parsed) {
    const spend = hasNegatives ? p.signed < 0 : p.signed > 0;
    if (!spend) {
      skipped++;
      continue;
    }
    transactions.push({ date: p.date, description: p.description, amount: Math.abs(p.signed) });
  }
  transactions.sort((a, b) => a.date.localeCompare(b.date));
  return { transactions, skipped, dateOrder: order };
}
