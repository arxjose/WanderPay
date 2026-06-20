"use client";

import { useEffect, useRef, useState } from "react";
import { Subscription } from "@/lib/types";

/**
 * Ticks once a second. When an active subscription is due it invokes `onDue`,
 * guarding against overlapping executions for the same subscription. Returns the
 * current time so the UI can render live countdowns.
 */
export function useScheduler(
  subscriptions: Subscription[],
  onDue: (sub: Subscription) => void | Promise<void>,
): number {
  const [now, setNow] = useState<number>(() => Date.now());

  const subsRef = useRef(subscriptions);
  subsRef.current = subscriptions;
  const onDueRef = useRef(onDue);
  onDueRef.current = onDue;
  const inFlight = useRef<Set<string>>(new Set());

  useEffect(() => {
    const tick = () => {
      const t = Date.now();
      setNow(t);
      for (const sub of subsRef.current) {
        if (sub.status !== "active") continue;
        if (t >= sub.nextRun && !inFlight.current.has(sub.id)) {
          inFlight.current.add(sub.id);
          Promise.resolve(onDueRef.current(sub)).finally(() => {
            inFlight.current.delete(sub.id);
          });
        }
      }
    };
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  return now;
}
