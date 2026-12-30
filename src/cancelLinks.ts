/**
 * Hand-built list of well-known services and where to cancel them.
 * URLs are the public account/membership pages (placeholder-safe: no user ids or tokens).
 * `match` is a lowercase substring tested against the cleaned merchant name.
 */
export interface CancelLink {
  name: string;
  match: string;
  url: string;
}

export const CANCEL_LINKS: CancelLink[] = [
  { name: "Netflix", match: "netflix", url: "https://www.netflix.com/cancelplan" },
  { name: "Spotify", match: "spotify", url: "https://www.spotify.com/account/subscription/" },
  { name: "Amazon Prime", match: "amazon prime", url: "https://www.amazon.com/mc" },
  { name: "Hulu", match: "hulu", url: "https://secure.hulu.com/account" },
  { name: "Disney+", match: "disney", url: "https://www.disneyplus.com/account" },
  { name: "YouTube Premium", match: "youtube", url: "https://www.youtube.com/paid_memberships" },
  { name: "Apple (iCloud, Music, TV+)", match: "apple", url: "https://support.apple.com/en-us/118428" },
  { name: "Adobe", match: "adobe", url: "https://account.adobe.com/plans" },
  { name: "Dropbox", match: "dropbox", url: "https://www.dropbox.com/account/plan" },
  { name: "Microsoft 365", match: "microsoft", url: "https://account.microsoft.com/services" },
];

export function findCancelLink(merchant: string): CancelLink | undefined {
  const m = merchant.toLowerCase();
  return CANCEL_LINKS.find((l) => m.includes(l.match));
}

export const GENERIC_STEPS: string[] = [
  "Log in to the service's website or app and open Account, Billing or Membership settings.",
  "Look for \"Cancel subscription\", \"Manage plan\" or \"Turn off auto-renew\".",
  "If you subscribed through Apple or Google Play, cancel in that store's subscriptions list instead.",
  "If you can't find it, search the help centre for \"cancel\" or use the contact form or chat.",
  "Save the confirmation email or screenshot, and check your next statement to confirm the charge stopped.",
  "If the charge continues, send the cancellation email below, then ask your bank to stop the payment.",
];
