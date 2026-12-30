const PREFIXES = [
  /^(debit|credit|check)\s*card\s*(purchase|payment)?\s*(at|to)?\s*/i,
  /^card\s*(purchase|payment)\s*(at|to)?\s*/i,
  /^(pos|ach|dd|ddr|sto|bp|fpi|vis|visa|recurring|recur|purchase|payment to|direct debit|debit|credit)\b[\s:*-]*/i,
  /^(sq|tst|sp|paypal|pp|pay|apl|google|amzn mktp)\s*\*\s*/i,
];

const STATES = new Set(
  "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC GB UK US USA".split(" "),
);

const SUFFIXES = new Set(["com", "co", "uk", "net", "org", "www", "inc", "llc", "ltd", "limited", "plc"]);

/**
 * Normalise a raw bank description to a merchant name usable for grouping:
 * strips card prefixes, store codes, numbers, punctuation and trailing state codes.
 * "SQ *NETFLIX.COM 866-579-7172 CA" -> "Netflix"
 */
export function cleanMerchant(raw: string): string {
  let s = raw.trim();
  // Repeat so stacked prefixes ("POS DEBIT SQ *X") are all removed.
  for (let changed = true; changed; ) {
    changed = false;
    for (const re of PREFIXES) {
      const next = s.replace(re, "");
      if (next !== s && next.length > 0) {
        s = next;
        changed = true;
      }
    }
  }
  s = s
    .replace(/[#*]\s*\w*\d\w*/g, " ") // store codes: #1234, *AB12
    .replace(/https?:\/\//gi, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " "); // punctuation (also splits netflix.com)
  let tokens = s
    .split(/\s+/)
    .filter(Boolean)
    .filter((t) => !/\d/.test(t)); // numbers, phone numbers, ref codes
  tokens = tokens.filter((t, i) => i === 0 || !SUFFIXES.has(t.toLowerCase()));
  while (tokens.length > 1 && STATES.has(tokens[tokens.length - 1].toUpperCase())) tokens.pop();
  if (tokens.length === 0) return "Unknown";
  return titleCase(tokens.join(" "));
}

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}
