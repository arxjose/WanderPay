// Tops up the keeper's devnet SOL so it can keep paying transaction fees.
// Run with:  npm run fund

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Connection, Keypair, LAMPORTS_PER_SOL } from "@solana/web3.js";
import bs58 from "bs58";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ENV_PATH = join(ROOT, ".env.local");

function parseEnv(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

async function main() {
  const env = parseEnv(ENV_PATH);
  if (!env.KEEPER_SECRET) {
    throw new Error("No KEEPER_SECRET in .env.local — run `npm run setup` first.");
  }
  const rpcUrl = env.NEXT_PUBLIC_RPC_URL || "https://api.devnet.solana.com";
  const connection = new Connection(rpcUrl, "confirmed");
  const keeper = Keypair.fromSecretKey(bs58.decode(env.KEEPER_SECRET.trim()));

  console.log("Keeper:", keeper.publicKey.toBase58());
  try {
    const sig = await connection.requestAirdrop(
      keeper.publicKey,
      2 * LAMPORTS_PER_SOL,
    );
    const latest = await connection.getLatestBlockhash();
    await connection.confirmTransaction({ signature: sig, ...latest });
    console.log("Airdrop confirmed.");
  } catch (e) {
    console.warn("Airdrop failed (devnet rate limit?):", e.message);
    console.log(
      `Fund manually at https://faucet.solana.com (devnet):\n  ${keeper.publicKey.toBase58()}`,
    );
  }
  const sol =
    (await connection.getBalance(keeper.publicKey)) / LAMPORTS_PER_SOL;
  console.log(`Keeper balance: ${sol.toFixed(3)} SOL`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
