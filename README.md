# Subscription Trimmer (privacy-first, CSV)

A browser-only tool: upload a bank statement CSV, see the recurring subscriptions it finds, mark the ones to cancel with a running monthly savings total, and get cancel help plus a copyable cancellation email. The file never leaves the browser: there is no backend and no network request with user data.

## Run it

```sh
npm install
npm run dev      # then open the printed local URL and click "Load sample"
npm test         # unit tests (vitest)
npm run build    # optional: typecheck + static build into dist/
```

## Supported CSV columns

Header names are matched loosely (case-insensitive); comma or semicolon delimiters; quoted fields.

| Meaning | Header contains | Notes |
| --- | --- | --- |
| Date | `date` | `YYYY-MM-DD`, US `MM/DD/YYYY` or UK `DD/MM/YYYY`. Order is auto-detected from any date with a day > 12; ambiguous files default to US. |
| Description | `desc`, `memo`, `detail`, `payee`, `narrative`, `merchant`, `name`, `reference` | Raw bank text, cleaned to a merchant name. |
| Amount | `amount`, `value` | Negative = spend. If a file has no negative numbers, positives are treated as spend. |
| Debit / credit | `debit`/`money out`/`paid out`/`withdrawal`, `credit`/`money in`/`paid in`/`deposit` | Used instead of Amount when there is no Amount column. |

With no recognisable header row, columns are assumed to be date, description, amount. Income rows and unparseable rows are skipped.

## What works

- Upload a CSV (or click **Load sample** for a US-format file, **Load UK sample** for a `DD/MM/YYYY` Money Out/In file) and see detected subscriptions with amount, cadence (monthly/yearly), last charge date and yearly cost (monthly x12, yearly x1). One-off purchases are not listed.
- Price increases between consecutive charges are flagged with a badge (Spotify in the sample).
- Keep/Cancel toggle per subscription with a running monthly savings total (yearly charges count as amount/12).
- "Cancel help" per subscription: a direct cancel link for ~10 known services (`src/cancelLinks.ts`), otherwise a generic checklist, plus a cancellation email (merchant, last charge date and amount, `[YOUR NAME]` / `[YOUR ACCOUNT EMAIL]` placeholders) with a Copy button.
- 37 unit tests cover parsing, merchant cleaning, detection, price increases, savings, cancel links, the email and both samples.

Not verified: the UI (toggle, help panel, copy button) was typechecked and built but not clicked through in a real browser in this build; the logic behind it is unit tested.

Detection rules (see `src/detectRecurring.ts`): monthly = at least 3 charges, gaps of 26-35 days; yearly = at least 2 charges, gaps of 350-380 days; consecutive amounts must be within 1.5x of each other. A yearly subscription is only detected if the statement covers two charges of it.

## What's faked

- Nothing external is faked (there are no external services). Limits to know about: the cancel links are a small hand-built list that I did not verify against live sites; amounts have no currency symbol; the sample data is synthetic.

## Next steps

1. Check the app in several real browsers and with real bank exports; tune header and merchant-cleaning rules on them.
2. Handle yearly subscriptions seen only once, plus weekly/quarterly cadences.
3. Let users fix a wrong detection (add or hide a subscription) and edit the email before copying.
4. Verify the cancel links automatically and add more services.
5. Currency detection and formatting, and a UI test (Playwright) for the toggle/copy flow.

## License

PolyForm Strict 1.0.0 (see `LICENSE`): noncommercial use only, and no changes or redistribution. The code is public so its checks can run, not for reuse.
