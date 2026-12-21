"use client";

import { useEffect, useRef } from "react";
import {
  beginContentSwipe,
  dragAxis,
  releaseDrag,
  type DragTrack,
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
    let start: DragTrack | null = null;
    const cancel = () => {
      start = null;
      if (card instanceof HTMLElement)
        card.style.removeProperty("--ft-card-progress");
    };
    const begin = (raw: Event) => {
      cancel();
      const e = raw as TouchEvent;
      if (
        busy ||
        e.touches.length !== 1 ||
        document.querySelector("dialog[open]")
      )
        return;
      const touch = e.touches[0];
      const initial = beginContentSwipe(
        touch,
        Date.now(),
        window.innerWidth,
        e.target,
      );
      if (initial) start = { ...initial, finger: touch.identifier, axis: null };
    };
    const move = (raw: Event) => {
      if (!start || !(card instanceof HTMLElement)) return;
      const e = raw as TouchEvent;
      if (e.touches.length !== 1 || e.touches[0].identifier !== start.finger) {
        cancel();
        return;
      }
      const point = e.touches[0];
      start.axis = dragAxis(start, point, start.axis);
      if (start.axis === "y") {
        cancel();
        return;
      }
      if (start.axis !== "x") return;
      const delta = (point.clientX - start.clientX) * (detail.open ? 1 : -1);
      card.style.setProperty(
        "--ft-card-progress",
        String(Math.max(0, Math.min(delta / 55, 1))),
      );
    };
    const end = (raw: Event) => {
      const event = raw as TouchEvent;
      const point = event.changedTouches[0];
      const direction =
        start &&
        event.changedTouches.length === 1 &&
        point.identifier === start.finger
          ? releaseDrag(start, point, Date.now())
          : null;
      cancel();
      if (direction && !busy && !document.querySelector("dialog[open]"))
        detail.open = direction === "left";
    };
    card.addEventListener("touchstart", begin, { passive: true });
    card.addEventListener("touchmove", move, { passive: true });
    card.addEventListener("touchend", end, { passive: true });
    card.addEventListener("touchcancel", cancel, { passive: true });
    return () => {
      card.removeEventListener("touchstart", begin);
      card.removeEventListener("touchmove", move);
      cancel();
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
