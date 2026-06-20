"use client";

import { FormEvent, useState } from "react";
import {
  APPROVE_CYCLES,
  DEFAULT_INTERVAL_SEC,
  OFFRAMP_PARTNER,
  TOKEN_SYMBOL,
} from "@/lib/config";
import { CORRIDORS, getCorridor } from "@/lib/corridors";
import { formatLocal, isValidInterval, validateDestination } from "@/lib/format";

export type NewPaymentValues = {
  label: string;
  destination: string;
  corridor: string;
  amountUi: number;
  intervalSec: number;
};

export function CreatePaymentForm({
  onCreate,
  disabled,
}: {
  onCreate: (values: NewPaymentValues) => Promise<void>;
  disabled?: boolean;
}) {
  const [label, setLabel] = useState("Apartment — rent");
  const [corridor, setCorridor] = useState(CORRIDORS[0].code);
  const [destination, setDestination] = useState("");
  const [amount, setAmount] = useState("0.01");
  const [interval, setInterval] = useState(String(DEFAULT_INTERVAL_SEC));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amountNum = Number(amount);
  const c = getCorridor(corridor);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const intervalSec = Number(interval);
    const destErr = validateDestination(destination);
    if (destErr) {
      setError(destErr);
      return;
    }
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setError("Enter an amount greater than 0.");
      return;
    }
    if (!isValidInterval(intervalSec)) {
      setError("Interval must be between 5 seconds and 31 days.");
      return;
    }

    setBusy(true);
    try {
      await onCreate({
        label: label.trim() || "Recurring payment",
        destination: destination.trim(),
        corridor,
        amountUi: amountNum,
        intervalSec,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const fieldCls =
    "w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm outline-none transition focus:border-brand/60 focus:ring-1 focus:ring-brand/40 disabled:opacity-50";
  const labelCls = "mb-1.5 block text-xs font-medium text-white/60";

  return (
    <form onSubmit={handleSubmit} className="card p-5">
      <h2 className="text-base font-semibold">Set up a recurring payment</h2>
      <p className="mt-1 text-xs text-white/50">
        One signature authorizes the schedule. Payments then fire automatically —
        the recipient just needs their local payment ID, not a wallet.
      </p>

      <div className="mt-4 space-y-3.5">
        <div>
          <label className={labelCls}>Label</label>
          <input
            className={fieldCls}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="What is this for?"
            disabled={disabled || busy}
          />
        </div>

        <div>
          <label className={labelCls}>Recipient&apos;s country</label>
          <select
            className={fieldCls}
            value={corridor}
            onChange={(e) => setCorridor(e.target.value)}
            disabled={disabled || busy}
          >
            {CORRIDORS.map((cc) => (
              <option key={cc.code} value={cc.code}>
                {cc.flag} {cc.country} — {cc.rail} ({cc.currency})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelCls}>{c.destinationLabel}</label>
          <input
            className={`${fieldCls} mono`}
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder={c.destinationPlaceholder}
            disabled={disabled || busy}
          />
          <p className="mt-1.5 text-[11px] text-white/40">
            Settles in {TOKEN_SYMBOL} to our {OFFRAMP_PARTNER}, paid out as{" "}
            {c.currency} via {c.rail}. No crypto wallet required.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Amount ({TOKEN_SYMBOL})</label>
            <input
              className={fieldCls}
              type="number"
              min="0"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={disabled || busy}
            />
            {amountNum > 0 && (
              <>
                <p className="mt-1 text-[11px] text-brand/80">
                  ≈ {formatLocal(amountNum, corridor)}{" "}
                  <span className="text-white/35">indicative</span>
                </p>
                <p className="mt-0.5 text-[11px] text-amber-300/80">
                  Prepays {(amountNum * APPROVE_CYCLES).toFixed(4)} {TOKEN_SYMBOL} now
                </p>
              </>
            )}
          </div>
          <div>
            <label className={labelCls}>Every (seconds)</label>
            <input
              className={fieldCls}
              type="number"
              min="5"
              step="1"
              value={interval}
              onChange={(e) => setInterval(e.target.value)}
              disabled={disabled || busy}
            />
          </div>
        </div>
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={disabled || busy}
        className="mt-4 w-full rounded-lg bg-gradient-to-r from-brand to-brand-2 px-4 py-3 text-sm font-semibold text-[#07111a] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Confirm in your wallet…" : "Start auto-pay"}
      </button>
      <p className="mt-2 text-center text-[11px] text-white/40">
        Tip: use ~30s intervals to see recurrence live.
      </p>
    </form>
  );
}
