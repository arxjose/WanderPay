import { NextRequest, NextResponse } from "next/server";
import {
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import { getConnection, getKeeper } from "@/lib/server/solana";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Devnet SOL the keeper sends to a freshly-generated demo wallet on first use. */
const FUND_LAMPORTS = 0.3 * LAMPORTS_PER_SOL;

/**
 * Funds the in-browser demo wallet with devnet SOL from the keeper so it can
 * pay tx fees + the recurring escrow. This is the "guaranteed-to-demo" fallback
 * — sidesteps third-party-wallet network-confusion issues entirely.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const owner = String(body?.owner ?? "");

    let ownerPk: PublicKey;
    try {
      ownerPk = new PublicKey(owner);
    } catch {
      return NextResponse.json({ error: "Invalid owner address" }, { status: 400 });
    }

    const connection = getConnection();
    const keeper = getKeeper();

    // Skip the transfer if the demo wallet already has enough SOL.
    const existing = await connection.getBalance(ownerPk);
    if (existing >= FUND_LAMPORTS / 2) {
      return NextResponse.json({
        skipped: true,
        balanceSol: existing / LAMPORTS_PER_SOL,
      });
    }

    const tx = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: keeper.publicKey,
        toPubkey: ownerPk,
        lamports: FUND_LAMPORTS,
      }),
    );
    const { blockhash, lastValidBlockHeight } =
      await connection.getLatestBlockhash("confirmed");
    tx.recentBlockhash = blockhash;
    tx.feePayer = keeper.publicKey;
    tx.sign(keeper);

    const signature = await connection.sendRawTransaction(tx.serialize(), {
      skipPreflight: true,
      maxRetries: 3,
    });
    await connection.confirmTransaction(
      { signature, blockhash, lastValidBlockHeight },
      "confirmed",
    );
    const balance = await connection.getBalance(ownerPk);

    return NextResponse.json({
      signature,
      balanceSol: balance / LAMPORTS_PER_SOL,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "fund-demo failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
