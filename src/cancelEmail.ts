import type { Subscription } from "./types";

/** Plain-text cancellation email. [YOUR NAME] and [YOUR ACCOUNT EMAIL] are left for the user to fill in. */
export function buildCancelEmail(s: Subscription): string {
  const amount = s.amount.toFixed(2);
  return `Subject: Please cancel my ${s.merchant} subscription

Hello ${s.merchant} Support,

I would like to cancel my ${s.merchant} subscription with immediate effect, and make sure it does not renew.

Account email: [YOUR ACCOUNT EMAIL]
Name on account: [YOUR NAME]
Most recent charge: ${amount} on ${s.lastCharge} (${s.cadence} billing)

Please confirm the cancellation in writing, tell me the date my access ends, and confirm that no further payments will be taken. If any charge is taken after today, I will ask for a refund.

Thank you,
[YOUR NAME]
`;
}
