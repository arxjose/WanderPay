"use client";

import { useCallback, useEffect, useState } from "react";
import { PaymentEvent, Subscription } from "@/lib/types";

const SUBS_KEY = "wanderpay.subscriptions.v4";
const EVENTS_KEY = "wanderpay.events.v4";
const MAX_EVENTS = 100;

function load<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore quota/serialization errors */
  }
}

export function useSubscriptions() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [events, setEvents] = useState<PaymentEvent[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Load once on mount (avoids SSR/client hydration mismatch).
  useEffect(() => {
    setSubscriptions(load<Subscription[]>(SUBS_KEY, []));
    setEvents(load<PaymentEvent[]>(EVENTS_KEY, []));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) save(SUBS_KEY, subscriptions);
  }, [subscriptions, hydrated]);

  useEffect(() => {
    if (hydrated) save(EVENTS_KEY, events);
  }, [events, hydrated]);

  const addSubscription = useCallback((sub: Subscription) => {
    setSubscriptions((prev) => [sub, ...prev]);
  }, []);

  const cancelSubscription = useCallback((id: string) => {
    setSubscriptions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: "cancelled" } : s)),
    );
  }, []);

  const removeSubscription = useCallback((id: string) => {
    setSubscriptions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  /** Called after a successful payment: count it and schedule the next one. */
  const advanceSubscription = useCallback((id: string) => {
    setSubscriptions((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const intervalMs = s.intervalSec * 1000;
        let next = s.nextRun + intervalMs;
        const now = Date.now();
        if (next <= now) next = now + intervalMs;
        return { ...s, cyclesDone: s.cyclesDone + 1, nextRun: next };
      }),
    );
  }, []);

  /** Called after a failed payment: retry shortly without counting a cycle. */
  const retrySubscription = useCallback((id: string, delayMs = 6000) => {
    setSubscriptions((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, nextRun: Date.now() + delayMs } : s,
      ),
    );
  }, []);

  const recordEvent = useCallback((event: PaymentEvent) => {
    setEvents((prev) => [event, ...prev].slice(0, MAX_EVENTS));
  }, []);

  const clearLog = useCallback(() => setEvents([]), []);

  return {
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
  };
}
