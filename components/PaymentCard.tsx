"use client";

import { OFFRAMP_ADDRESS, explorerAddr } from "@/lib/config";
import { getCorridor } from "@/lib/corridors";
import { countdown, formatAmount, formatLocal, payoutLabel } from "@/lib/format";
import { Subscription } from "@/lib/types";

export function PaymentCard({
  sub,
  now,
  totalSentUi,
  onCancel,
  onRemove,
}: {
  sub: Subscription;
  now: number;
  totalSentUi: number;
  onCancel: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const active = sub.status === "active";
  const due = active && now >= sub.nextRun;
  const c = getCorridor(sub.corridor);

  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                active ? "bg-brand" : "bg-white/30"
              } ${due ? "animate-ping" : ""}`}
            />
            <h3 className="truncate text-sm font-semibold">{sub.label}</h3>
          </div>
          <div className="mt-1 text-xs text-white/45">
            <span title={c.country}>{c.flag}</span>{" "}
            <span className="text-white/35">{c.rail}:</span>{" "}
            <span className="mono text-white/70">{sub.destination}</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-sm font-bold">{formatAmount(sub.amountUi)}</div>
          <div className="text-[11px] text-brand/80">
            ≈ {formatLocal(sub.amountUi, sub.corridor)}
          </div>
          <div className="text-[11px] text-white/45">every {sub.intervalSec}s</div>
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-1.5 rounded-md bg-brand/5 px-2 py-1.5 text-[11px] text-brand/80">
        <span>↳</span>
        <span>{payoutLabel(sub.corridor)}</span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <Stat label="Payments" value={String(sub.cyclesDone)} />
        <Stat label="Total sent" value={formatAmount(totalSentUi)} />
        <Stat
          label={active ? "Next" : "Status"}
          value={
            active
              ? due
                ? "sending…"
                : countdown(sub.nextRun, now)
              : "Cancelled"
          }
          highlight={active}
        />
      </div>

      <div className="mt-3 flex items-center justify-between">
        <a
          href={explorerAddr(OFFRAMP_ADDRESS)}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11px] text-white/35 transition hover:text-brand"
        >
          settlement ↗
        </a>
        {active ? (
          <button
            onClick={() => onCancel(sub.id)}
            className="flex items-center gap-1.5 rounded-md border border-red-400/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="6" width="12" height="12" rx="1.5"/>
            </svg>
            Stop payments
          </button>
        ) : (
          <button
            onClick={() => onRemove(sub.id)}
            className="rounded-md border border-white/15 px-3 py-1.5 text-xs text-white/50 transition hover:text-white/80"
          >
            Remove
          </button>
        )}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-lg bg-black/20 px-2 py-2">
      <div className="text-[10px] uppercase tracking-wider text-white/40">
        {label}
      </div>
      <div
        className={`mt-0.5 text-sm font-semibold ${
          highlight ? "text-brand" : ""
        }`}
      >
        {value}
      </div>
    </div>
  );
}
