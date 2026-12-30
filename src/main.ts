import "./style.css";
// Bundled at build time; no network request is made to load them.
import sampleUs from "../samples/sample-us.csv?raw";
import sampleUk from "../samples/sample-uk.csv?raw";
import { parseCsv } from "./parseCsv";
import { detectSubscriptions } from "./detectRecurring";
import { monthlySavings } from "./savings";
import { buildCancelEmail } from "./cancelEmail";
import { findCancelLink, GENERIC_STEPS } from "./cancelLinks";
import type { Subscription } from "./types";

interface State {
  subs: Subscription[] | null;
  cancelled: Set<string>;
  skipped: number;
  error: string;
  selected: string | null;
}

const state: State = { subs: null, cancelled: new Set(), skipped: 0, error: "", selected: null };
const app = document.getElementById("app")!;

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const money = (n: number) => n.toFixed(2);

function loadCsvText(text: string) {
  const { transactions, skipped } = parseCsv(text);
  state.error = transactions.length === 0 ? "No spending rows found. Expected columns: date, description, amount." : "";
  state.subs = detectSubscriptions(transactions);
  state.skipped = skipped;
  state.cancelled = new Set();
  state.selected = null;
  render();
}

function row(s: Subscription): string {
  const isCancel = state.cancelled.has(s.merchant);
  const inc = s.priceIncrease
    ? `<span class="badge" title="Went from ${money(s.priceIncrease.from)} to ${money(s.priceIncrease.to)} on ${s.priceIncrease.date}">▲ price up ${money(s.priceIncrease.from)} → ${money(s.priceIncrease.to)}</span>`
    : "";
  return `<tr class="${isCancel ? "cancelled" : ""}">
    <td>${esc(s.merchant)} ${inc}</td>
    <td class="num">${money(s.amount)}</td>
    <td>${s.cadence}</td>
    <td>${s.lastCharge}</td>
    <td class="num">${money(s.yearlyCost)}</td>
    <td><button data-toggle="${esc(s.merchant)}" class="${isCancel ? "is-cancel" : "is-keep"}">${isCancel ? "Cancel" : "Keep"}</button>
      <button data-help="${esc(s.merchant)}">Cancel help</button></td>
  </tr>`;
}

function detail(): string {
  const s = state.subs?.find((x) => x.merchant === state.selected);
  if (!s) return "";
  const link = findCancelLink(s.merchant);
  const help = link
    ? `<p>Cancel <strong>${esc(link.name)}</strong> here: <a id="cancel-link" href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">${esc(link.url)}</a></p>`
    : `<p>No direct link for <strong>${esc(s.merchant)}</strong>. General steps:</p>
       <ol id="generic-steps">${GENERIC_STEPS.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>`;
  return `<section class="help"><h2>Cancel ${esc(s.merchant)}</h2>${help}</section>
    <section class="email"><h3>Cancellation email</h3>
      <textarea id="email-text" readonly>${esc(buildCancelEmail(s))}</textarea>
      <p><button id="copy">Copy to clipboard</button> <span id="copy-status" role="status"></span></p>
    </section>`;
}

function render() {
  const subs = state.subs;
  const savings = subs ? monthlySavings(subs, state.cancelled) : 0;
  app.innerHTML = `
    <h1>Subscription Trimmer</h1>
    <p class="privacy">🔒 Your file never leaves your browser. Everything is processed on this page; nothing is uploaded or stored.</p>
    <div class="controls">
      <label>Bank statement CSV: <input type="file" id="file" accept=".csv,text/csv" /></label>
      <button id="load-sample">Load sample</button>
      <button id="load-sample-uk">Load UK sample</button>
    </div>
    ${state.error ? `<p class="error">${esc(state.error)}</p>` : ""}
    ${
      subs && !state.error
        ? subs.length === 0
          ? "<p>No recurring subscriptions found.</p>"
          : `<table>
        <thead><tr><th>Subscription</th><th>Amount</th><th>Cadence</th><th>Last charge</th><th>Yearly cost</th><th>Action</th></tr></thead>
        <tbody>${subs.map(row).join("")}</tbody></table>
        <p class="total">Monthly savings if cancelled: <strong id="savings">${money(savings)}</strong>
        (<span id="yearly-savings">${money(savings * 12)}</span> / year)</p>`
        : ""
    }
    <div id="detail">${detail()}</div>`;

  app.querySelector<HTMLInputElement>("#file")!.addEventListener("change", async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (f) loadCsvText(await f.text()); // read locally via File API; no network
  });
  app.querySelector("#load-sample")!.addEventListener("click", () => loadCsvText(sampleUs));
  app.querySelector("#load-sample-uk")!.addEventListener("click", () => loadCsvText(sampleUk));
  app.querySelector<HTMLButtonElement>("#copy")?.addEventListener("click", async () => {
    const ta = app.querySelector<HTMLTextAreaElement>("#email-text")!;
    const status = app.querySelector("#copy-status")!;
    try {
      await navigator.clipboard.writeText(ta.value);
      status.textContent = "Copied!";
    } catch {
      ta.select(); // clipboard API unavailable: fall back to manual copy
      status.textContent = "Select the text and copy it manually (Ctrl/Cmd+C).";
    }
  });
  app.querySelectorAll<HTMLButtonElement>("button[data-help]").forEach((b) =>
    b.addEventListener("click", () => {
      state.selected = b.dataset.help!;
      render();
    }),
  );
  app.querySelectorAll<HTMLButtonElement>("button[data-toggle]").forEach((b) =>
    b.addEventListener("click", () => {
      const m = b.dataset.toggle!;
      if (state.cancelled.has(m)) state.cancelled.delete(m);
      else state.cancelled.add(m);
      render();
    }),
  );
}

render();
