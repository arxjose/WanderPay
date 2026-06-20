# WanderPay

**Recurring cross-border stablecoin payments on Solana.**

The MVP face: a digital nomad sets up auto-rent abroad — money pays their host on
a schedule, in stablecoin, with no bank account. The same rail underneath powers
migrant remittances and remote-team payroll.

> Devnet demo. Stablecoin in, stablecoin out. No fiat on/off-ramp, no KYC — those
> are narrated as the real-world moat, not built.

---

## How it works

The hard part of a live demo is making a payment **fire by itself** — on-chain,
with no wallet popup each cycle, nothing happening off-screen. WanderPay does it
with the SPL **delegate** primitive instead of a custom on-chain program (so it's
bulletproof to stand up in a day):

1. **Connect** Phantom (Solana wallet adapter, devnet).
2. **Set up** a recurring payment (recipient's **country + local payment ID**,
   amount, interval) — **no recipient wallet needed**. This is **one** signed
   transaction that: ensures the payer's token account, creates the off-ramp
   partner's settlement account, and `approve`s a server-side **keeper** to debit
   up to `amount × cycles` of the stablecoin.
3. **It pays itself.** A client scheduler pings `/api/execute` each interval; the
   keeper (the approved delegate) signs a `transferChecked` server-side and pays
   the fee. Every payment is a real on-chain transfer, visible on Solana Explorer.
4. **The last mile (off-ramp).** Funds settle to the **off-ramp partner** wallet
   with the landlord's payout destination stamped on-chain as a memo. The partner
   converts USDC → local currency (e.g. **฿THB via PromptPay**). In this devnet
   demo the partner is simulated by a settlement wallet; the THB payout is
   narrated. The recipient never touches crypto.
5. **Dashboard** shows active payments with live countdowns and a streaming feed
   of payments as they fire, each linking to the explorer. Cancel anytime.

The stablecoin is **our own devnet SPL mint** ("test USDC", 6 decimals) so the
demo never depends on an external faucet — a `+1000` button mints test funds to
the connected wallet via `/api/faucet`.

```
Browser (Phantom)                    Next.js server (keeper)            Solana devnet
  │  approve(keeper, allowance) ───────────────────────────────────────▶ on-chain
  │                                                                         (1 sig)
  │  every interval: POST /api/execute ─▶ keeper signs transferChecked ──▶ on-chain
  │                                        (delegate, pays fee)             (auto)
```

## Architecture

| Piece | Where |
| --- | --- |
| Wallet connect, scheduler, dashboard | `app/page.tsx`, `hooks/`, `components/` |
| One-signature setup tx (approve) | `lib/solana-client.ts` |
| Keeper execution (delegate transfer) | `app/api/execute/route.ts` |
| Test-USDC faucet (mint authority) | `app/api/faucet/route.ts` |
| Keeper/mint provisioning | `scripts/setup.mjs` |
| Server-only secrets (keeper key) | `lib/server/solana.ts` |

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind v4 · `@solana/web3.js` ·
`@solana/spl-token` · Solana wallet adapter (Phantom).

## Getting started

```bash
npm install --legacy-peer-deps      # React 19 peer ranges
npm run setup                       # provision keeper + devnet test-USDC mint → .env.local
npm run dev                         # http://localhost:3000
```

`npm run setup` generates a keeper keypair, funds it with devnet SOL, and creates
the test-USDC mint. If the public faucet rate-limits the airdrop (HTTP 429), the
script prints the keeper address and waits — **fund it** at
<https://faucet.solana.com> (devnet) or send devnet SOL from any wallet, then it
continues. Re-running `npm run setup` reuses the same keeper.

Top up the keeper's fee SOL anytime with `npm run fund`.

### Environment

All config lives in `.env.local` (git-ignored), written by `npm run setup`. See
`.env.example`. The only secret is `KEEPER_SECRET` — it is read **only** in
server code (`lib/server/solana.ts`, guarded by `server-only`) and never reaches
the browser.

## Demo script (≈2 min)

1. Open the app, click **Connect**, approve in Phantom (devnet).
2. Hit **+1000** to mint test USDC to your wallet.
3. Pick the recipient's **country** (Thailand→PromptPay, Indonesia→GoPay,
   India→UPI, …), type any local ID for it, amount `50`, interval `30`. Click
   **Start auto-pay** → approve the single transaction. (No second wallet needed —
   the recipient is just their local payment ID.)
4. ~2s later **payment #1** fires and appears in the live feed.
5. **Wait.** ~30s later **payment #2 fires by itself** — point at the feed and
   the Solana Explorer link. That's the winning moment.
6. (Optional) Set up a second payment type to show it's a *rail*, not a feature.
   Hit **Cancel** to show payments stop instantly.

> Tip: keep the interval at ~30s so recurrence is visible inside the slot.

## Production hardening (narrate, don't build)

- **On-chain binding:** funds always settle to the server-controlled off-ramp
  wallet (the client can't name an arbitrary recipient), but cadence + amount are
  still enforced client-side. Production binds payer, amount, and cadence on-chain
  via a program/PDA so the keeper can never pay early or for the wrong amount.
- **Real off-ramp integration:** swap the simulated settlement wallet for a
  licensed payout partner (USDC → THB → PromptPay), with per-beneficiary deposit
  addresses and recipient KYC. Real USDC instead of a devnet test mint.
- **KYC / money-transmitter licensing** — the real-world moat.
- Keeper key in a KMS/HSM; per-payer allowances; idempotency keys on execute.

## Security

- Secrets live in `.env.local`, never committed (`.env*` is git-ignored).
- The keeper secret key is server-only; no private keys in client code.
- Faucet + execute amounts are capped server-side.
