# Task: Subscription Trimmer (privacy-first, CSV)

Build a browser-only web tool where someone uploads a bank statement CSV, sees detected recurring subscriptions, marks ones to cancel with a running monthly savings total, and gets cancel help plus a copyable cancellation email.

## Build
1. Set up a TypeScript static web app (Vite or plain bundler) with `npm test` and one command to run it locally
2. Write a CSV parser in the browser that maps common columns (date, description, amount) with simple header detection, supporting US and UK date formats
3. Write merchant name cleaning that strips store codes, card prefixes, numbers and punctuation to a normalized name
4. Write recurring detection: group by merchant, find roughly monthly or yearly cadence, tolerate small date and amount drift
5. Flag price increases between consecutive charges of a subscription
6. Render a subscription list with amount, cadence, last charge date and yearly cost, plus a Keep/Cancel toggle and a running monthly savings total
7. Add cancel help: a small hand-built list of about 10 services with cancel page links, else a generic steps checklist
8. Generate a cancellation email text for a chosen subscription with a copy-to-clipboard button
9. Add sample CSV files and a Load sample button, plus unit tests for parsing, cleaning, detection and price increase flags

## Include
- All processing happens client side; no network requests are made with user data and no backend exists
- Sample CSV in `samples/` with about 40 rows including Netflix, Spotify, a gym, a yearly charge, a price increase, and noise one-off purchases
- Cancel links list stored in a single data file `cancelLinks.ts` with placeholder-safe well-known URLs
- Yearly cost computed as amount times 12 for monthly, amount for yearly
- Short on-page note that the file never leaves the browser
- README documents the run command and the CSV columns supported
- Email template includes merchant name, last charge date and amount, with a placeholder for the user's name and account email

## Out of scope
- Plaid or any live bank connection
- Cancelling on the user's behalf or phone calls
- Bill negotiation
- Accounts, saved history, persistence and a mobile app
- Email inbox scanning
- Support for every bank's CSV format beyond a few common layouts
- Curating 30 merchants or country-specific link lists
- Sending emails from the app

## Acceptance checks
- `npm test` passes, covering parsing, merchant cleaning, recurring detection and price increase flagging
- Running the documented command and clicking Load sample shows the expected subscriptions with amount, cadence, last charge date and yearly cost, and the one-off purchases are not listed
- Toggling a subscription to Cancel updates the monthly savings total, and toggling back reduces it
- The sample's price-increase subscription is visibly flagged
- Selecting a known service shows its cancel link, an unknown one shows the generic checklist, and the generated email text can be copied

_Written by the Build Planner (plan.task/1) from the proposal for 2026-12-14-subscription-trimmer-all-have._
