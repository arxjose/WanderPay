import "server-only";

import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import bs58 from "bs58";
import { DECIMALS, MINT_ADDRESS, RPC_URL } from "@/lib/config";

/**
 * Server-only Solana helpers. The keeper's secret key NEVER leaves the server —
 * it is read from process.env (KEEPER_SECRET) and only used inside API routes.
 */

let _connection: Connection | null = null;
export function getConnection(): Connection {
  if (!_connection) {
    _connection = new Connection(RPC_URL, "confirmed");
  }
  return _connection;
}

let _keeper: Keypair | null = null;
/**
 * The keeper acts as (a) SPL delegate that debits approved payers on schedule
 * and (b) mint authority for the devnet test stablecoin / faucet.
 */
export function getKeeper(): Keypair {
  if (_keeper) return _keeper;
  const secret = process.env.KEEPER_SECRET;
  if (!secret) {
    throw new Error(
      "KEEPER_SECRET is not set. Run `npm run setup` to provision the keeper + mint.",
    );
  }
  try {
    _keeper = Keypair.fromSecretKey(bs58.decode(secret.trim()));
  } catch {
    throw new Error("KEEPER_SECRET is not a valid base58-encoded secret key.");
  }
  return _keeper;
}

export function getMint(): PublicKey {
  if (!MINT_ADDRESS) {
    throw new Error(
      "NEXT_PUBLIC_MINT_ADDRESS is not set. Run `npm run setup` first.",
    );
  }
  return new PublicKey(MINT_ADDRESS);
}

/** Convert human units (e.g. 50) to base units for a 6-decimal mint. */
export function toBaseUnits(amountUi: number): bigint {
  return BigInt(Math.round(amountUi * 10 ** DECIMALS));
}
