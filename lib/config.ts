// Client-safe configuration. Only NEXT_PUBLIC_* values live here so this file
// can be imported from both client components and server routes.

export type Cluster = "devnet" | "mainnet-beta" | "testnet";

export const NETWORK = (process.env.NEXT_PUBLIC_NETWORK ?? "devnet") as Cluster;

export const RPC_URL =
  process.env.NEXT_PUBLIC_RPC_URL ?? "https://api.devnet.solana.com";

/** The devnet test-stablecoin mint WanderPay issues (set by `npm run setup`). */
export const MINT_ADDRESS = process.env.NEXT_PUBLIC_MINT_ADDRESS ?? "";

/** Public key of the server-side keeper that executes scheduled transfers. */
export const KEEPER_PUBKEY = process.env.NEXT_PUBLIC_KEEPER_PUBKEY ?? "";

/**
 * Off-ramp settlement wallet. Simulates the licensed partner that receives the
 * stablecoin and pays the recipient in local currency (THB via PromptPay).
 * Every scheduled payment settles here on-chain; the human destination rides
 * along as a transaction memo.
 */
export const OFFRAMP_ADDRESS = process.env.NEXT_PUBLIC_OFFRAMP_ADDRESS ?? "";

/** Display name for the simulated off-ramp partner. */
export const OFFRAMP_PARTNER = "off-ramp partner";

/** Native SOL has 9 decimals. */
export const DECIMALS = 9;
export const TOKEN_SYMBOL = "SOL";

/** Indicative SOL→USD rate for the local-currency narrative (demo only). */
export const SOL_TO_USD = 200;

/**
 * When a recurring payment is created the user funds an escrow account with
 * this many cycles' worth of the amount in a single transaction. Acts as a
 * spend cap and removes the need for per-cycle signatures.
 */
export const APPROVE_CYCLES = 12;

/** Demo default so the recurrence is visible inside a 2-minute pitch slot. */
export const DEFAULT_INTERVAL_SEC = 30;

export const CONFIGURED = Boolean(
  MINT_ADDRESS && KEEPER_PUBKEY && OFFRAMP_ADDRESS,
);

export function explorerTx(signature: string): string {
  return `https://explorer.solana.com/tx/${signature}?cluster=${NETWORK}`;
}

export function explorerAddr(address: string): string {
  return `https://explorer.solana.com/address/${address}?cluster=${NETWORK}`;
}
