"use client";

import { useEffect, useRef } from "react";
import {
  beginContentSwipe,
  finishContentSwipe,
  type SwipeStart,
} from "@/lib/swipe-gesture";

// A swipe only opens the existing edit dialog; it never submits changes.
export function TransactionSwipe({ children }: { children: React.ReactNode }) {
  const controls = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const current = controls.current;
    const row = current?.closest("[data-transaction-swipe]");
    if (!current || !row) return;
    let start: SwipeStart | null = null;
    const begin = (raw: Event) => {
      const e = raw as TouchEvent;
      start =
        e.touches.length === 1
          ? beginContentSwipe(
              e.touches[0],
              Date.now(),
              window.innerWidth,
              e.target,
            )
          : null;
    };
    const end = (raw: Event) => {
      const e = raw as TouchEvent;
      const direction =
        e.changedTouches.length === 1
          ? finishContentSwipe(start, e.changedTouches[0], Date.now())
          : null;
      start = null;
      if (direction === "left" && !document.querySelector("dialog[open]")) {
        current
          .querySelector<HTMLButtonElement>("button[aria-haspopup='dialog']")
          ?.click();
      }
    };
    const tap = (e: Event) => {
      if (
        !(e.target instanceof Element) ||
        !e.target.closest(
          ".ft-ledger-copy, .ft-ledger-amount, .orbit-ledger-icon",
        ) ||
        window.getSelection()?.toString() ||
        document.querySelector("dialog[open]")
      )
        return;
      current
        .querySelector<HTMLButtonElement>("button[aria-haspopup='dialog']")
        ?.click();
    };
    const cancel = () => {
      start = null;
    };
    row.addEventListener("click", tap);
    row.addEventListener("touchstart", begin, { passive: true });
    row.addEventListener("touchend", end, { passive: true });
    row.addEventListener("touchcancel", cancel, { passive: true });
    return () => {
      row.removeEventListener("click", tap);
      row.removeEventListener("touchstart", begin);
      row.removeEventListener("touchend", end);
      row.removeEventListener("touchcancel", cancel);
    };
  }, []);
  return (
    <div ref={controls} className="row-actions">
      {children}
    </div>
  );
}
