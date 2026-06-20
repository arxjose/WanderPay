// Provisions the WanderPay devnet backend:
//   1. a keeper keypair (delegate executor + mint authority)
//   2. funds it with devnet SOL (airdrop, or manual fallback)
//   3. a fresh 6-decimal SPL "test USDC" mint
// then writes everything to .env.local. Idempotent: re-running reuses any
// existing keeper/mint already in .env.local.
//
// Run with:  npm run setup

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
} from "@solana/web3.js";
import { createMint, getMint } from "@solana/spl-token";
import bs58 from "bs58";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ENV_PATH = join(ROOT, ".env.local");
const DECIMALS = 6;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseEnv(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

function writeEnv(path, vars) {
  const body =
    Object.entries(vars)
      .map(([k, v]) => `${k}=${v}`)
      .join("\n") + "\n";
  writeFileSync(path, body);
}

async function ensureSol(connection, keeper, minSol = 1) {
  const bal = async () =>
    (await connection.getBalance(keeper.publicKey)) / LAMPORTS_PER_SOL;
  if ((await bal()) >= minSol) return;

  console.log("Requesting devnet airdrop for keeper…");
  try {
    const sig = await connection.requestAirdrop(
      keeper.publicKey,
      2 * LAMPORTS_PER_SOL,
    );
    const latest = await connection.getLatestBlockhash();
    await connection.confirmTransaction({ signature: sig, ...latest });
  } catch (e) {
    console.warn("  airdrop failed:", e.message);
  }

  if ((await bal()) < minSol) {
    console.log(
      `\n⚠  Keeper needs devnet SOL. Fund this address, then it will continue:\n` +
        `   ${keeper.publicKey.toBase58()}\n` +
        `   Faucet: https://faucet.solana.com  (select devnet, paste the address)\n`,
    );
    const deadline = Date.now() + 180_000;
    while (Date.now() < deadline) {
      await sleep(4000);
      if ((await bal()) >= minSol) {
        console.log("  funded ✓");
        break;
      }
      process.stdout.write(".");
    }
    process.stdout.write("\n");
  }

  if ((await bal()) < minSol) {
    throw new Error(
      "Keeper is still unfunded. Fund it and re-run `npm run setup`.",
    );
  }
}

async function main() {
  const env = parseEnv(ENV_PATH);
  const rpcUrl =
    env.NEXT_PUBLIC_RPC_URL ||
    process.env.NEXT_PUBLIC_RPC_URL ||
    "https://api.devnet.solana.com";
  const connection = new Connection(rpcUrl, "confirmed");

  // 1. Keeper — reuse existing if present.
  let keeper;
  if (env.KEEPER_SECRET) {
    keeper = Keypair.fromSecretKey(bs58.decode(env.KEEPER_SECRET.trim()));
    console.log("Reusing keeper:", keeper.publicKey.toBase58());
  } else {
    keeper = Keypair.generate();
    console.log("Generated keeper:", keeper.publicKey.toBase58());
  }

  // Off-ramp settlement wallet — simulates the licensed partner that receives
  // USDC and pays the landlord local currency (THB via PromptPay). We only ever
  // send TO it, so we just need its address (no secret stored).
  let offrampAddr = env.NEXT_PUBLIC_OFFRAMP_ADDRESS || "";
  if (offrampAddr) {
    console.log("Reusing off-ramp settlement wallet:", offrampAddr);
  } else {
    offrampAddr = Keypair.generate().publicKey.toBase58();
    console.log("Generated off-ramp settlement wallet:", offrampAddr);
  }

  // Persist the keeper immediately so funding is resumable: if the airdrop is
  // rate-limited, you can fund the printed address and re-run `npm run setup`
  // and it will reuse this exact keeper.
  writeEnv(ENV_PATH, {
    NEXT_PUBLIC_RPC_URL: rpcUrl,
    NEXT_PUBLIC_NETWORK: env.NEXT_PUBLIC_NETWORK || "devnet",
    NEXT_PUBLIC_MINT_ADDRESS: env.NEXT_PUBLIC_MINT_ADDRESS || "",
    NEXT_PUBLIC_KEEPER_PUBKEY: keeper.publicKey.toBase58(),
    NEXT_PUBLIC_OFFRAMP_ADDRESS: offrampAddr,
    KEEPER_SECRET: bs58.encode(keeper.secretKey),
  });

  // 2. Fund. 0.3 SOL is plenty for mint creation + many transfers/fees.
  await ensureSol(connection, keeper, 0.3);
  const sol = (await connection.getBalance(keeper.publicKey)) / LAMPORTS_PER_SOL;
  console.log(`Keeper balance: ${sol.toFixed(3)} SOL`);

  // 3. Mint — reuse if a valid one is recorded.
  let mint;
  if (env.NEXT_PUBLIC_MINT_ADDRESS) {
    try {
      const mintPk = new PublicKey(env.NEXT_PUBLIC_MINT_ADDRESS);
      await getMint(connection, mintPk);
      mint = mintPk;
      console.log("Reusing mint:", mint.toBase58());
    } catch {
      console.log("Recorded mint not found on-chain; creating a new one.");
    }
  }
  if (!mint) {
    console.log("Creating devnet test-USDC mint…");
    mint = await createMint(
      connection,
      keeper, // payer
      keeper.publicKey, // mint authority
      keeper.publicKey, // freeze authority
      DECIMALS,
    );
    console.log("Mint created:", mint.toBase58());
  }

  writeEnv(ENV_PATH, {
    NEXT_PUBLIC_RPC_URL: rpcUrl,
    NEXT_PUBLIC_NETWORK: env.NEXT_PUBLIC_NETWORK || "devnet",
    NEXT_PUBLIC_MINT_ADDRESS: mint.toBase58(),
    NEXT_PUBLIC_KEEPER_PUBKEY: keeper.publicKey.toBase58(),
    NEXT_PUBLIC_OFFRAMP_ADDRESS: offrampAddr,
    KEEPER_SECRET: bs58.encode(keeper.secretKey),
  });

  console.log(`\n✓ Wrote ${ENV_PATH}`);
  console.log("✓ Setup complete. Start the app:  npm run dev\n");
}

main().catch((e) => {
  console.error("\nSetup failed:", e.message);
  process.exit(1);
});
