/** One spending transaction. `amount` is always positive money spent. */
export interface Transaction {
  /** ISO date, YYYY-MM-DD */
  date: string;
  description: string;
  amount: number;
}

export type Cadence = "monthly" | "yearly";

export interface Subscription {
  merchant: string;
  cadence: Cadence;
  /** Most recent charge amount */
  amount: number;
  lastCharge: string;
  /** monthly x12, yearly x1 */
  yearlyCost: number;
  /** Monthly equivalent (amount for monthly, amount/12 for yearly) */
  monthlyCost: number;
  charges: Transaction[];
  priceIncrease?: { from: number; to: number; date: string };
}
