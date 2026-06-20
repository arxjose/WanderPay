import { SOL_TO_USD, TOKEN_SYMBOL } from "./config";
import { getCorridor } from "./corridors";

export function shortAddr(addr: string, chars = 4): string {
  if (!addr) return "";
  if (addr.length <= chars * 2 + 1) return addr;
  return `${addr.slice(0, chars)}…${addr.slice(-chars)}`;
}

export function formatAmount(amountUi: number): string {
  return `${amountUi.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  })} ${TOKEN_SYMBOL}`;
}

/** Indicative local-currency payout for a corridor (presentational — demo rail is SOL). */
export function formatLocal(amountUi: number, corridorCode: string): string {
  const c = getCorridor(corridorCode);
  const localAmount = amountUi * SOL_TO_USD * c.usdRate;
  return `${c.symbol}${Math.round(localAmount).toLocaleString()}`;
}

/** How the off-ramp partner delivers funds, for the payout badge. */
export function payoutLabel(corridorCode: string): string {
  const c = getCorridor(corridorCode);
  return `Paid out as ${c.currency} via ${c.rail}`;
}

/** Returns an error message, or null if the destination looks usable. */
export function validateDestination(value: string): string | null {
  return value.trim().length >= 3
    ? null
    : "Enter the recipient's local payout destination.";
}

export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/** "in 12s" / "now" for a future epoch-ms timestamp. */
export function countdown(target: number, now: number): string {
  const sec = Math.max(0, Math.round((target - now) / 1000));
  if (sec <= 0) return "now";
  if (sec < 60) return `in ${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `in ${m}m ${s}s`;
}

export function isValidInterval(sec: number): boolean {
  return Number.isFinite(sec) && sec >= 5 && sec <= 60 * 60 * 24 * 31;
}
