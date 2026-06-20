"use client";

import {
  Connection,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import { KEEPER_PUBKEY } from "./config";

/**
 * Builds the single transaction the user signs at setup: a SystemProgram
 * transfer of `prepaidUi` SOL from the user to the keeper, which acts as the
 * recurring-payment escrow.
 *
 * Why SOL instead of SPL USDC for this demo: Phantom only displays SPL mints
 * in its registry, and our devnet test USDC isn't there, so its simulator
 * rejects approve instructions on it. Native SOL transfers are the most basic
 * Solana operation — every wallet simulates them cleanly. In production we'd
 * use real Circle USDC; same recurring engine, same off-ramp partner pattern.
 */
export async function buildSetupTransaction(params: {
  payer: PublicKey;
  prepaidUi: number;
}): Promise<Transaction> {
  const { payer, prepaidUi } = params;
  const keeper = new PublicKey(KEEPER_PUBKEY);
  const lamports = Math.round(prepaidUi * LAMPORTS_PER_SOL);

  return new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: payer,
      toPubkey: keeper,
      lamports,
    }),
  );
}

/** Reads the connected wallet's native SOL balance in human units. */
export async function getSolBalanceUi(
  connection: Connection,
  owner: PublicKey,
): Promise<number> {
  const lamports = await connection.getBalance(owner);
  return lamports / LAMPORTS_PER_SOL;
}
