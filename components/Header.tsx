"use client";

import dynamic from "next/dynamic";
import { NETWORK } from "@/lib/config";

// WalletMultiButton touches the DOM/wallet; load client-only to avoid SSR mismatch.
const WalletMultiButton = dynamic(
  () =>
    import("@solana/wallet-adapter-react-ui").then(
      (m) => m.WalletMultiButton,
    ),
  { ssr: false },
);

export function Header() {
  return (
    <header className="flex items-center justify-between gap-4 px-5 py-4 sm:px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-2 text-lg font-black text-[#07111a]">
          W
        </div>
        <div className="leading-tight">
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold tracking-tight">WanderPay</span>
            <span className="rounded-full border border-brand/40 bg-brand/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand">
              {NETWORK}
            </span>
          </div>
          <p className="hidden text-xs text-white/50 sm:block">
            Recurring cross-border stablecoin payments
          </p>
        </div>
      </div>

      <WalletMultiButton />
    </header>
  );
}
