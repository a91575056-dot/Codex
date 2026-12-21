"use client";

import { useEffect, useRef } from "react";
import {
  beginContentSwipe,
  finishContentSwipe,
  type SwipeStart,
} from "@/lib/swipe-gesture";

export function SwipeDisclosure({
  label,
  children,
  busy = false,
}: {
  label: string;
  children: React.ReactNode;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const detail = ref.current;
    const card = detail?.closest("[data-swipe-disclosure]");
    if (!detail || !card) return;
    let start: SwipeStart | null = null;
    const begin = (raw: Event) => {
      const event = raw as TouchEvent;
      start =
        !busy && event.touches.length === 1
          ? beginContentSwipe(
              event.touches[0],
              Date.now(),
              window.innerWidth,
              event.target,
            )
          : null;
    };
    const end = (raw: Event) => {
      const event = raw as TouchEvent;
      const direction =
        event.changedTouches.length === 1
          ? finishContentSwipe(start, event.changedTouches[0], Date.now())
          : null;
      start = null;
      if (direction && !busy && !document.querySelector("dialog[open]"))
        detail.open = direction === "left";
    };
    const cancel = () => {
      start = null;
    };
    card.addEventListener("touchstart", begin, { passive: true });
    card.addEventListener("touchend", end, { passive: true });
    card.addEventListener("touchcancel", cancel, { passive: true });
    return () => {
      card.removeEventListener("touchstart", begin);
      card.removeEventListener("touchend", end);
      card.removeEventListener("touchcancel", cancel);
    };
  }, [busy]);
  return (
    <details className="goal-detail" ref={ref}>
      <summary>{label}</summary>
      <div data-no-swipe>{children}</div>
    </details>
  );
}
