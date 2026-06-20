"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { Header } from "@/components/Header";
import { CreatePaymentForm, NewPaymentValues } from "@/components/CreatePaymentForm";
import { PaymentCard } from "@/components/PaymentCard";
import { ActivityLog } from "@/components/ActivityLog";
import { Landing } from "@/components/Landing";
import { useSubscriptions } from "@/hooks/useSubscriptions";
import { useScheduler } from "@/hooks/useScheduler";
import { useDemoWallet } from "@/hooks/useDemoWallet";
import { buildSetupTransaction, getSolBalanceUi } from "@/lib/solana-client";
import { APPROVE_CYCLES, CONFIGURED, explorerAddr } from "@/lib/config";
import { formatAmount, shortAddr } from "@/lib/format";
import { Subscription } from "@/lib/types";

type StatusInfo = {
  configured: boolean;
  keeperFunded?: boolean;
  keeperSol?: number;
  error?: string;
};

export default function Home() {
  const { connection } = useConnection();
  const phantom = useWallet();
  const demo = useDemoWallet();

  // Either wallet can drive the app. Demo wallet wins when connected (it's the
  // "guaranteed-to-work" fallback when third-party wallets fight us on devnet).
  const publicKey = demo.connected ? demo.publicKey : phantom.publicKey;
  const signTransaction = demo.connected ? demo.signTransaction : phantom.signTransaction;
  const sendTransaction = phantom.sendTransaction;
  const connected = demo.connected || phantom.connected;
  const usingDemo = demo.connected;
  const me = publicKey?.toBase58() ?? null;

  const {
    subscriptions,
    events,
    hydrated,
    addSubscription,
    cancelSubscription,
    removeSubscription,
    advanceSubscription,
    retrySubscription,
    recordEvent,
    clearLog,
  } = useSubscriptions();

  // Wallet's native SOL balance (the only balance now — payments are SOL transfers).
  const [balanceUi, setBalanceUi] = useState<number | null>(null);
  const [status, setStatus] = useState<StatusInfo | null>(null);

  // Scope subscriptions / events to the connected wallet.
  const mySubs = useMemo(
    () => subscriptions.filter((s) => s.payer === me),
    [subscriptions, me],
  );
  const activeSubs = useMemo(
    () => mySubs.filter((s) => s.status === "active"),
    [mySubs],
  );
  const mySubIds = useMemo(() => new Set(mySubs.map((s) => s.id)), [mySubs]);
  const myEvents = useMemo(
    () => events.filter((e) => mySubIds.has(e.subId)),
    [events, mySubIds],
  );

  const totalSent = useMemo(
    () =>
      myEvents
        .filter((e) => e.status === "success")
        .reduce((sum, e) => sum + e.amountUi, 0),
    [myEvents],
  );
  const paymentsFired = useMemo(
    () => myEvents.filter((e) => e.status === "success").length,
    [myEvents],
  );

  const refreshBalance = useCallback(async () => {
    if (!publicKey) return;
    try {
      setBalanceUi(await getSolBalanceUi(connection, publicKey));
    } catch {
      /* ignore transient RPC errors */
    }
  }, [connection, publicKey]);

  useEffect(() => {
    if (connected) refreshBalance();
    else setBalanceUi(null);
  }, [connected, refreshBalance]);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus({ configured: false, error: "status unavailable" }));
  }, []);

  // The scheduler: fire each due payment via the server-side keeper.
  const onDue = useCallback(
    async (sub: Subscription) => {
      try {
        const res = await fetch("/api/execute", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            payer: sub.payer,
            destination: sub.destination,
            corridor: sub.corridor,
            amountUi: sub.amountUi,
          }),
        });
        const data = await res.json();
        if (!res.ok || data.error) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        recordEvent({
          id: crypto.randomUUID(),
          subId: sub.id,
          label: sub.label,
          destination: sub.destination,
          corridor: sub.corridor,
          amountUi: sub.amountUi,
          ts: Date.now(),
          status: "success",
          signature: data.signature,
        });
        advanceSubscription(sub.id);
        refreshBalance();
      } catch (err) {
        recordEvent({
          id: crypto.randomUUID(),
          subId: sub.id,
          label: sub.label,
          destination: sub.destination,
          corridor: sub.corridor,
          amountUi: sub.amountUi,
          ts: Date.now(),
          status: "error",
          error: err instanceof Error ? err.message : "execution failed",
        });
        retrySubscription(sub.id);
      }
    },
    [recordEvent, advanceSubscription, retrySubscription, refreshBalance],
  );

  const now = useScheduler(activeSubs, onDue);

  const createPayment = useCallback(
    async (values: NewPaymentValues) => {
      if (!publicKey) throw new Error("Connect your wallet first.");
      if (!CONFIGURED) throw new Error("Backend not configured — run `npm run setup`.");

      // Prepay this subscription's full budget into the keeper escrow up-front
      // in one signature. The keeper then dispenses it on schedule. Simple SOL
      // transfer — Phantom simulates it cleanly with no token-mint headaches.
      const prepaidUi = values.amountUi * APPROVE_CYCLES;

      // Guard: if the user asks to escrow more SOL than they hold, surface a
      // clear error BEFORE Phantom does (Phantom's generic "not enough SOL /
      // failed to simulate" message confused us for over an hour).
      if (balanceUi !== null) {
        // Leave headroom for the network fee + account rent (~0.001 SOL).
        const required = prepaidUi + 0.001;
        if (required > balanceUi) {
          throw new Error(
            `Need ${prepaidUi.toFixed(4)} SOL for ${APPROVE_CYCLES} cycles ` +
              `(amount × ${APPROVE_CYCLES}), but wallet has ${balanceUi.toFixed(4)} SOL. ` +
              `Try a smaller amount like ${(balanceUi / (APPROVE_CYCLES * 2)).toFixed(4)} SOL per payment.`,
          );
        }
      }

      const tx = await buildSetupTransaction({
        payer: publicKey,
        prepaidUi,
      });

      const latest = await connection.getLatestBlockhash("confirmed");
      tx.recentBlockhash = latest.blockhash;
      tx.feePayer = publicKey;

      // Sign-only flow: Phantom just produces a signature; the app submits
      // the raw transaction via its own RPC (Helius). This avoids Phantom's
      // signAndSendTransaction security pre-check, which silently rejects
      // some unfamiliar instruction shapes (SPL approve + idempotent ATA) on
      // devnet with an empty "Unexpected error". `signTransaction` is the
      // lower-level primitive every Solana wallet supports.
      let signature: string;
      if (signTransaction) {
        try {
          const signed = await signTransaction(tx);
          signature = await connection.sendRawTransaction(signed.serialize(), {
            skipPreflight: true,
            maxRetries: 3,
          });
        } catch (e: unknown) {
          const err = e as { message?: string; logs?: string[]; cause?: unknown; name?: string };
          console.error("signTransaction/send failed:", err, err?.cause, err?.logs);
          throw new Error(
            `${err?.name ?? "WalletError"}: ${err?.message ?? "wallet rejected the transaction"}`,
          );
        }
      } else {
        // Fallback for older wallets that only expose signAndSend.
        signature = await sendTransaction(tx, connection, { skipPreflight: true });
      }

      await connection.confirmTransaction(
        { signature, ...latest },
        "confirmed",
      );

      const sub: Subscription = {
        id: crypto.randomUUID(),
        label: values.label,
        destination: values.destination,
        corridor: values.corridor,
        amountUi: values.amountUi,
        intervalSec: values.intervalSec,
        payer: publicKey.toBase58(),
        createdAt: Date.now(),
        nextRun: Date.now() + 2500, // first payment fires ~2.5s after setup
        cyclesDone: 0,
        approveSig: signature,
        status: "active",
      };
      addSubscription(sub);
      refreshBalance();
    },
    [publicKey, connection, sendTransaction, activeSubs, addSubscription, refreshBalance],
  );

  const totalSentPerSub = useCallback(
    (subId: string) =>
      myEvents
        .filter((e) => e.subId === subId && e.status === "success")
        .reduce((sum, e) => sum + e.amountUi, 0),
    [myEvents],
  );

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col">
      <Header />

      {/* Banners */}
      {!CONFIGURED && (
        <Banner tone="warn">
          Backend not configured. Run <code className="mono">npm run setup</code>{" "}
          to provision the devnet keeper, off-ramp wallet + test stablecoin, then
          restart the dev server.
        </Banner>
      )}
      {CONFIGURED && status && status.configured && status.keeperFunded === false && (
        <Banner tone="warn">
          Keeper wallet is low on devnet SOL
          {typeof status.keeperSol === "number"
            ? ` (${status.keeperSol.toFixed(3)} SOL)`
            : ""}
          . Top it up so scheduled payments can pay fees:{" "}
          <code className="mono">npm run fund</code>.
        </Banner>
      )}

      <main className="flex-1 px-5 pb-16 sm:px-8">
        {!connected ? (
          <Landing
            onDemoConnect={async () => {
              await demo.connect();
              setTimeout(refreshBalance, 800);
            }}
            demoConnecting={demo.connecting}
          />
        ) : (
          <div className="mt-4">
            {usingDemo && publicKey && (
              <div className="mb-4 flex items-center justify-between rounded-lg border border-brand/30 bg-brand/5 px-4 py-2.5 text-xs">
                <div className="text-brand">
                  <span className="font-semibold">Demo wallet active</span>
                  <span className="text-white/45">
                    {" "}· in-browser keypair, pre-funded ·{" "}
                    <a
                      className="mono underline hover:text-brand"
                      href={explorerAddr(publicKey.toBase58())}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {shortAddr(publicKey.toBase58(), 5)}
                    </a>
                  </span>
                </div>
                <button
                  onClick={() => demo.disconnect()}
                  className="text-white/50 transition hover:text-white"
                >
                  Disconnect
                </button>
              </div>
            )}

            {/* Stat strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <BalanceCard balanceUi={balanceUi} />
              <StatBox label="Active payments" value={String(activeSubs.length)} />
              <StatBox label="Payments fired" value={String(paymentsFired)} />
              <StatBox label="Total sent" value={formatAmount(totalSent)} />
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,360px)_1fr]">
              <div className="space-y-5">
                <CreatePaymentForm onCreate={createPayment} disabled={!CONFIGURED} />
              </div>

              <div className="grid gap-5 xl:grid-cols-2">
                <section>
                  <div className="mb-3 flex items-center justify-between px-1">
                    <h2 className="text-sm font-semibold text-white/70">
                      Active payments
                    </h2>
                    {activeSubs.length >= 2 && (
                      <button
                        onClick={() => {
                          if (confirm(`Stop all ${activeSubs.length} active payments?`)) {
                            activeSubs.forEach((s) => cancelSubscription(s.id));
                          }
                        }}
                        className="flex items-center gap-1.5 rounded-md border border-red-400/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
                      >
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                          <rect x="6" y="6" width="12" height="12" rx="1.5"/>
                        </svg>
                        Stop all ({activeSubs.length})
                      </button>
                    )}
                  </div>
                  {!hydrated ? null : mySubs.length === 0 ? (
                    <div className="card flex items-center justify-center p-8 text-center text-sm text-white/40">
                      No recurring payments yet. Set one up to the left.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {mySubs.map((sub) => (
                        <PaymentCard
                          key={sub.id}
                          sub={sub}
                          now={now}
                          totalSentUi={totalSentPerSub(sub.id)}
                          onCancel={cancelSubscription}
                          onRemove={removeSubscription}
                        />
                      ))}
                    </div>
                  )}
                </section>

                <section className="min-h-[300px]">
                  <ActivityLog events={myEvents} onClear={clearLog} />
                </section>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-white/5 px-5 py-5 text-center text-xs text-white/35 sm:px-8">
        WanderPay · devnet demo · stablecoin in, local currency out · the same
        rail powers remittances &amp; payroll
      </footer>
    </div>
  );
}

function Banner({
  tone,
  children,
}: {
  tone: "warn" | "info";
  children: React.ReactNode;
}) {
  const cls =
    tone === "warn"
      ? "border-amber-400/30 bg-amber-400/10 text-amber-200"
      : "border-brand/30 bg-brand/10 text-brand";
  return (
    <div className={`mx-5 rounded-lg border px-4 py-2.5 text-xs sm:mx-8 ${cls}`}>
      {children}
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="card px-4 py-3">
      <div className="text-[11px] uppercase tracking-wider text-white/40">
        {label}
      </div>
      <div className="mt-1 text-xl font-bold">{value}</div>
    </div>
  );
}

function BalanceCard({ balanceUi }: { balanceUi: number | null }) {
  const low = balanceUi !== null && balanceUi < 0.05;
  return (
    <div className="card px-4 py-3">
      <div className="text-[11px] uppercase tracking-wider text-white/40">
        Your balance (devnet)
      </div>
      <div className="mt-1 text-xl font-bold">
        {balanceUi === null ? "—" : formatAmount(balanceUi)}
      </div>
      {low && (
        <div className="text-[11px] text-amber-300">
          Low — grab devnet SOL from{" "}
          <a
            className="underline"
            href="https://faucet.solana.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            faucet.solana.com
          </a>
        </div>
      )}
    </div>
  );
}
