"use client";

import dynamic from "next/dynamic";
import { CORRIDORS } from "@/lib/corridors";

const WalletMultiButton = dynamic(
  () =>
    import("@solana/wallet-adapter-react-ui").then((m) => m.WalletMultiButton),
  { ssr: false },
);

export function Landing({
  onDemoConnect,
  demoConnecting,
}: {
  onDemoConnect: () => void;
  demoConnecting: boolean;
}) {
  return (
    <div className="relative">
      {/* HERO */}
      <section className="relative grid items-center gap-10 px-2 py-12 lg:grid-cols-[1.05fr_1fr] lg:gap-12 lg:py-16">
        {/* Left: copy + CTAs */}
        <div className="relative z-10">
          <div className="risein inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-white/65 backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand/70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
            </span>
            Live on Solana devnet · recurring payments engine
          </div>

          <h1 className="risein-1 mt-6 text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-[5rem]">
            Auto-pay rent
            <br />
            abroad.{" "}
            <span className="gradient-text">No bank.</span>
          </h1>

          <p className="risein-2 mt-6 max-w-xl text-lg leading-relaxed text-white/65 sm:text-xl">
            Set up a recurring international payment once. Your landlord gets
            paid in <span className="text-white">their local currency</span>, on{" "}
            <span className="text-white">their usual app</span> — every single
            month. No popups, no wires, no bank account.
          </p>

          <div className="risein-3 mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              onClick={onDemoConnect}
              disabled={demoConnecting}
              className="pulse-glow group relative overflow-hidden rounded-xl bg-gradient-to-r from-brand to-brand-2 px-7 py-4 text-base font-semibold text-[#07111a] shadow-lg shadow-brand/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="relative z-10 flex items-center gap-2">
                {demoConnecting ? "Provisioning demo wallet…" : "Launch demo"}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
                </svg>
              </span>
            </button>

            <div className="flex items-center gap-3">
              <span className="text-xs uppercase tracking-wider text-white/30">or</span>
              <WalletMultiButton />
            </div>
          </div>

          <p className="risein-4 mt-3 text-xs text-white/35">
            One-click demo spins up a pre-funded devnet wallet. No installs.
          </p>

          {/* Stat strip */}
          <div className="risein-4 mt-10 grid max-w-xl grid-cols-3 gap-3">
            {[
              ["$0.0001", "fee / payment"],
              ["~1 sec", "to confirm"],
              ["8", "countries today"],
            ].map(([v, l]) => (
              <div key={l} className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 backdrop-blur">
                <div className="gradient-text text-2xl font-bold leading-none">
                  {v}
                </div>
                <div className="mt-1 text-[11px] uppercase tracking-wider text-white/45">
                  {l}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: floating payment card stack */}
        <div className="relative h-[460px] sm:h-[520px]">
          <HeroVisual />
        </div>
      </section>

      {/* CORRIDOR MARQUEE */}
      <section className="relative mt-4 overflow-hidden">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-[#070b14] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-[#070b14] to-transparent" />
        <div className="flex w-max marquee-track gap-3 px-2">
          {[...CORRIDORS, ...CORRIDORS].map((c, i) => (
            <div
              key={`${c.code}-${i}`}
              className="flex items-center gap-2.5 whitespace-nowrap rounded-full border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-white/75"
            >
              <span className="text-lg">{c.flag}</span>
              <span className="font-medium text-white">{c.country}</span>
              <span className="text-white/30">·</span>
              <span className="text-white/55">{c.rail}</span>
              <span className="text-white/30">·</span>
              <span className="mono text-brand/80">{c.currency}</span>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mt-16 px-2 sm:mt-20">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Three steps. <span className="gradient-text">One signature.</span>
          </h2>
          <p className="mt-3 text-base text-white/60 sm:text-lg">
            The whole flow takes under a minute. After that, payments fire
            themselves — until you cancel.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            {
              n: "01",
              t: "Pick a country",
              d: "Choose where your recipient lives. Type their PromptPay, UPI, GoPay or bank number — that's their entire profile.",
            },
            {
              n: "02",
              t: "Set amount + cadence",
              d: "How much. How often. We show the indicative local-currency amount in real time so the landlord knows what to expect.",
            },
            {
              n: "03",
              t: "Sign once. Done.",
              d: "One transaction funds the schedule. Every payment after that fires automatically, on-chain, with an explorer receipt.",
            },
          ].map((s, i) => (
            <div
              key={s.n}
              className={`card relative overflow-hidden p-6 transition hover:border-brand/40 risein-${i + 1}`}
            >
              <div className="gradient-text text-4xl font-extrabold leading-none">
                {s.n}
              </div>
              <h3 className="mt-4 text-lg font-semibold text-white">{s.t}</h3>
              <p className="mt-2 text-sm text-white/55 leading-relaxed">
                {s.d}
              </p>
              <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-brand/5 blur-2xl transition group-hover:bg-brand/10" />
            </div>
          ))}
        </div>
      </section>

      {/* VALUE PROP STRIP */}
      <section className="mt-16 grid gap-6 px-2 sm:mt-20 lg:grid-cols-2">
        <div className="card relative overflow-hidden p-7">
          <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-brand/10 blur-3xl" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-brand">
            The recipient
          </h3>
          <p className="mt-3 text-2xl font-bold leading-tight">
            Never touches crypto.<br/>
            <span className="text-white/55 font-medium">Money lands in their normal bank or e-wallet.</span>
          </p>
          <p className="mt-4 text-sm text-white/55">
            Our licensed payout partners convert stablecoin into Thai Baht,
            Indian Rupees, Indonesian Rupiah — whatever the recipient&apos;s
            country uses. The landlord just sees &ldquo;rent arrived.&rdquo;
          </p>
        </div>

        <div className="card relative overflow-hidden p-7">
          <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-brand-2/10 blur-3xl" />
          <h3 className="text-xs font-semibold uppercase tracking-wider" style={{color: "var(--brand-2)"}}>
            The rail
          </h3>
          <p className="mt-3 text-2xl font-bold leading-tight">
            Rent today.<br/>
            <span className="text-white/55 font-medium">Payroll &amp; remittances next.</span>
          </p>
          <p className="mt-4 text-sm text-white/55">
            The same engine that auto-pays rent will power global payroll for
            remote teams and a Western Union competitor for the $700B/yr
            remittance market.
          </p>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mt-16 px-2 sm:mt-24">
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.04] to-white/[0.01] p-8 text-center sm:p-12">
          <div className="absolute inset-0 -z-10">
            <div className="absolute -top-20 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-brand/20 blur-3xl" />
            <div className="absolute bottom-0 left-1/4 h-56 w-56 rounded-full bg-brand-2/15 blur-3xl" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            See your first recurring payment{" "}
            <span className="gradient-text">fire by itself.</span>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-white/60">
            Click the button. We&apos;ll spin up a demo wallet pre-funded with
            devnet SOL — no Phantom needed.
          </p>
          <div className="mt-6 flex justify-center">
            <button
              onClick={onDemoConnect}
              disabled={demoConnecting}
              className="rounded-xl bg-gradient-to-r from-brand to-brand-2 px-8 py-4 text-base font-semibold text-[#07111a] shadow-lg shadow-brand/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {demoConnecting ? "Provisioning…" : "Launch the demo →"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

/** The right-side hero visual: three stacked corridor cards that drift gently. */
function HeroVisual() {
  // Pick three representative corridors that look great together.
  const sample = [
    { ...CORRIDORS.find((c) => c.code === "TH")!, amount: 0.005, ms: "00:14" },
    { ...CORRIDORS.find((c) => c.code === "ID")!, amount: 0.005, ms: "00:08" },
    { ...CORRIDORS.find((c) => c.code === "PH")!, amount: 0.005, ms: "00:22" },
  ];

  return (
    <div className="relative h-full w-full">
      {/* Glow */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute right-10 top-10 h-64 w-64 rounded-full bg-brand/20 blur-3xl" />
        <div className="absolute bottom-10 left-10 h-64 w-64 rounded-full bg-brand-2/20 blur-3xl" />
      </div>

      {/* Faux phone / receipt stack */}
      <div className="absolute right-0 top-4 w-[88%] max-w-[400px] sm:right-4">
        <div className="card drift relative overflow-hidden p-5 backdrop-blur-xl">
          <div className="absolute -inset-px rounded-2xl shimmer opacity-40" />
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2 text-[11px] text-white/45">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand/70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
              </span>
              LIVE PAYMENT FEED
            </div>
            <span className="text-[10px] text-white/30">devnet</span>
          </div>

          <div className="mt-4 space-y-2.5">
            {sample.map((s, i) => (
              <div
                key={s.code}
                className={`flex items-center justify-between rounded-xl border border-white/5 bg-black/30 px-3.5 py-2.5 ${
                  i === 0 ? "flash" : ""
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/15 text-base">
                    {s.flag}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-white">
                      Sent → {s.rail}
                    </div>
                    <div className="text-[11px] text-white/45">
                      {s.country} · in {s.ms}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-white">
                    {s.amount} SOL
                  </div>
                  <div className="text-[11px] text-brand/80">
                    ≈ {s.symbol}
                    {Math.round(s.amount * 200 * s.usdRate).toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] text-white/40">
            <span>3 active schedules</span>
            <span className="mono text-brand/70">on-chain ↗</span>
          </div>
        </div>
      </div>

      {/* Floating side card */}
      <div className="absolute bottom-6 left-0 w-[64%] max-w-[280px] sm:left-2">
        <div className="card drift-2 p-4 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-white/40">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10"/>
              <polyline points="12 6 12 12 16 14"/>
            </svg>
            Next payment
          </div>
          <div className="mt-2 text-lg font-bold text-white">in 8 seconds</div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
            <div className="h-full w-[63%] rounded-full bg-gradient-to-r from-brand to-brand-2" />
          </div>
          <div className="mt-2 text-[11px] text-white/40">
            Bangkok rent · 🇹🇭 PromptPay
          </div>
        </div>
      </div>

      {/* Floating top-left badge */}
      <div className="absolute left-2 top-0 sm:left-0">
        <div className="card drift-3 flex items-center gap-3 px-4 py-3 backdrop-blur-xl">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-brand-2 text-sm font-black text-[#07111a]">
            ✓
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-white/40">
              One signature
            </div>
            <div className="text-sm font-semibold text-white">
              Authorizes the schedule
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
