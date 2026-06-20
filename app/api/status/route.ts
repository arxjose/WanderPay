import { NextResponse } from "next/server";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { MINT_ADDRESS, NETWORK, OFFRAMP_ADDRESS } from "@/lib/config";
import { getConnection, getKeeper } from "@/lib/server/solana";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Health check the UI uses to confirm the keeper + mint are provisioned and funded. */
export async function GET() {
  // "Configured" depends only on env/secrets — not on a live RPC call, so a
  // rate-limited RPC never makes a provisioned backend look unconfigured.
  let keeperPubkey: string;
  try {
    keeperPubkey = getKeeper().publicKey.toBase58();
  } catch (err) {
    const message = err instanceof Error ? err.message : "Not configured";
    return NextResponse.json({ configured: false, error: message });
  }
  if (!MINT_ADDRESS || !OFFRAMP_ADDRESS) {
    return NextResponse.json({
      configured: false,
      error: "Mint or off-ramp wallet not set — run `npm run setup`.",
    });
  }

  // Balance is best-effort: a transient RPC error leaves funding "unknown",
  // not "unfunded", so the UI doesn't raise a false alarm.
  let keeperSol: number | null = null;
  let keeperFunded: boolean | undefined;
  try {
    const lamports = await getConnection().getBalance(getKeeper().publicKey);
    keeperSol = lamports / LAMPORTS_PER_SOL;
    keeperFunded = keeperSol > 0.05;
  } catch {
    /* RPC rate-limited or down; report unknown */
  }

  return NextResponse.json({
    configured: true,
    network: NETWORK,
    mint: MINT_ADDRESS,
    offramp: OFFRAMP_ADDRESS,
    keeper: keeperPubkey,
    keeperSol,
    keeperFunded,
  });
}
