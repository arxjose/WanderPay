"use client";

import { Keypair, PublicKey, Transaction } from "@solana/web3.js";
import bs58 from "bs58";
import { useCallback, useEffect, useState } from "react";

const KEY = "wanderpay.demo-wallet.v1";

/**
 * In-browser demo wallet. Sidesteps third-party wallet network/simulation
 * confusion by generating a keypair locally and signing transactions in-app.
 * The keypair is persisted in localStorage so the same demo wallet survives
 * page refreshes. On first connect, the server-side keeper auto-funds it with
 * devnet SOL so the demo flow works end-to-end with zero external setup.
 */
export function useDemoWallet() {
  const [keypair, setKeypair] = useState<Keypair | null>(null);
  const [connecting, setConnecting] = useState(false);

  // Restore any existing demo keypair on mount.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return;
    try {
      setKeypair(Keypair.fromSecretKey(bs58.decode(raw)));
    } catch {
      window.localStorage.removeItem(KEY);
    }
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    try {
      let kp = keypair;
      if (!kp) {
        kp = Keypair.generate();
        window.localStorage.setItem(KEY, bs58.encode(kp.secretKey));
        setKeypair(kp);
      }
      // Top up from the keeper so the demo wallet can pay fees + escrow.
      await fetch("/api/fund-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner: kp.publicKey.toBase58() }),
      });
      return kp;
    } finally {
      setConnecting(false);
    }
  }, [keypair]);

  const disconnect = useCallback(() => {
    window.localStorage.removeItem(KEY);
    setKeypair(null);
  }, []);

  const signTransaction = useCallback(
    async (tx: Transaction): Promise<Transaction> => {
      if (!keypair) throw new Error("Demo wallet not connected.");
      tx.partialSign(keypair);
      return tx;
    },
    [keypair],
  );

  return {
    publicKey: keypair?.publicKey ?? null,
    connected: !!keypair,
    connecting,
    connect,
    disconnect,
    signTransaction,
  } as {
    publicKey: PublicKey | null;
    connected: boolean;
    connecting: boolean;
    connect: () => Promise<Keypair>;
    disconnect: () => void;
    signTransaction: (tx: Transaction) => Promise<Transaction>;
  };
}
