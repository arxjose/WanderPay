import { NextRequest, NextResponse } from "next/server";
import {
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import { OFFRAMP_ADDRESS } from "@/lib/config";
import { getCorridor } from "@/lib/corridors";
import { getConnection, getKeeper } from "@/lib/server/solana";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// SPL Memo program — stamps the human payout destination on-chain so the
// off-ramp partner knows who to pay in local currency.
const MEMO_PROGRAM_ID = new PublicKey(
  "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr",
);

/**
 * Fires one scheduled payment. The keeper holds the user's prepaid escrow (in
 * SOL, per setup tx) and forwards a slice to the off-ramp partner each cycle,
 * with the recipient's local-rail payout ID attached as a memo. The user never
 * signs again after setup — recurrence happens server-side.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const destination = String(body?.destination ?? "").slice(0, 120);
    const corridor = getCorridor(String(body?.corridor ?? ""));
    const amountUi = Number(body?.amountUi);

    if (!OFFRAMP_ADDRESS) {
      return NextResponse.json(
        { error: "Off-ramp settlement wallet not configured" },
        { status: 500 },
      );
    }
    if (!Number.isFinite(amountUi) || amountUi <= 0) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }

    let offrampPk: PublicKey;
    try {
      offrampPk = new PublicKey(OFFRAMP_ADDRESS);
    } catch {
      return NextResponse.json(
        { error: "Invalid off-ramp address" },
        { status: 500 },
      );
    }

    const connection = getConnection();
    const keeper = getKeeper();
    const lamports = Math.round(amountUi * LAMPORTS_PER_SOL);

    const tx = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: keeper.publicKey,
        toPubkey: offrampPk,
        lamports,
      }),
    );

    if (destination) {
      const memo = `WanderPay payout → ${corridor.rail} ${destination} (${corridor.currency} via ${corridor.country})`;
      tx.add(
        new TransactionInstruction({
          keys: [],
          programId: MEMO_PROGRAM_ID,
          data: Buffer.from(memo, "utf8"),
        }),
      );
    }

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

    return NextResponse.json({ signature });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Execution failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
