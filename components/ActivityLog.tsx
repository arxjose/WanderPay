"use client";

import { explorerTx } from "@/lib/config";
import { formatAmount, formatLocal, formatTime } from "@/lib/format";
import { PaymentEvent } from "@/lib/types";

export function ActivityLog({
  events,
  onClear,
}: {
  events: PaymentEvent[];
  onClear: () => void;
}) {
  return (
    <div className="card flex h-full flex-col p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand/60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand" />
          </span>
          <h2 className="text-base font-semibold">Live payment feed</h2>
        </div>
        {events.length > 0 && (
          <button
            onClick={onClear}
            className="text-xs text-white/40 transition hover:text-white/70"
          >
            Clear
          </button>
        )}
      </div>

      {events.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-10 text-center text-sm text-white/40">
          Payments will stream in here the moment they fire on-chain.
        </div>
      ) : (
        <ul className="mt-4 space-y-2 overflow-y-auto pr-1">
          {events.map((ev) => (
            <li
              key={ev.id}
              className="flash flex items-center justify-between gap-3 rounded-lg border border-white/5 bg-black/20 px-3 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs ${
                    ev.status === "success"
                      ? "bg-brand/15 text-brand"
                      : "bg-red-500/15 text-red-300"
                  }`}
                >
                  {ev.status === "success" ? "↑" : "!"}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">
                    {ev.status === "success" ? (
                      <>
                        Sent {formatAmount(ev.amountUi)} →{" "}
                        <span className="mono text-white/60">
                          {ev.destination}
                        </span>
                      </>
                    ) : (
                      <span className="text-red-300">
                        Failed: {ev.error ?? "unknown error"}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-white/40">
                    {ev.status === "success" && (
                      <span className="text-brand/70">
                        ≈ {formatLocal(ev.amountUi, ev.corridor)} payout ·{" "}
                      </span>
                    )}
                    {ev.label} · {formatTime(ev.ts)}
                  </div>
                </div>
              </div>
              {ev.signature && (
                <a
                  href={explorerTx(ev.signature)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded-md border border-white/10 px-2.5 py-1 text-[11px] text-white/60 transition hover:border-brand/40 hover:text-brand"
                >
                  Explorer ↗
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
