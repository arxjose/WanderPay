export type SubscriptionStatus = "active" | "cancelled";

/** A recurring payment the user has set up. Lives in localStorage (client). */
export type Subscription = {
  id: string;
  /** Human label, e.g. "Lisbon apartment — rent". */
  label: string;
  /** Where the recipient gets paid on their local rail (not a wallet). */
  destination: string;
  /** Payout corridor (country code) — see lib/corridors. */
  corridor: string;
  /** Amount per cycle in human units (e.g. 50 = 50 USDC). */
  amountUi: number;
  /** Interval between payments, in seconds. */
  intervalSec: number;
  /** Payer wallet (the connected user, base58). */
  payer: string;
  createdAt: number;
  /** Epoch ms when the next payment should fire. */
  nextRun: number;
  cyclesDone: number;
  /** Signature of the on-chain approve tx that authorized the keeper. */
  approveSig: string;
  status: SubscriptionStatus;
};

export type PaymentEventStatus = "success" | "error";

/** A single fired (or attempted) payment, shown in the live activity log. */
export type PaymentEvent = {
  id: string;
  subId: string;
  label: string;
  destination: string;
  corridor: string;
  amountUi: number;
  ts: number;
  status: PaymentEventStatus;
  signature?: string;
  error?: string;
};
