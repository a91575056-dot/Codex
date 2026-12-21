"use client";
import { useEffect, useRef, type PointerEvent } from "react";
import { qualifySheetPull, type SwipeStart } from "@/lib/swipe-gesture";

export function SwipeSheetHandle({
  dialog,
}: {
  dialog: React.RefObject<HTMLDialogElement | null>;
}) {
  const drag = useRef<(SwipeStart & { pointer: number }) | null>(null);
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  function reset() {
    drag.current = null;
    if (dialog.current?.hasAttribute("data-sheet-exiting")) return;
    dialog.current?.removeAttribute("data-sheet-dragging");
    dialog.current?.style.removeProperty("--ft-sheet-offset");
  }
  function start(e: PointerEvent<HTMLDivElement>) {
    if (
      !e.isPrimary ||
      e.pointerType === "mouse" ||
      !dialog.current?.open ||
      dialog.current.hasAttribute("data-sheet-exiting") ||
      !window.matchMedia("(max-width: 640px)").matches ||
      e.clientX < 44 ||
      e.clientX > window.innerWidth - 44
    )
      return;
    drag.current = {
      pointer: e.pointerId,
      clientX: e.clientX,
      clientY: e.clientY,
      at: Date.now(),
    };
    dialog.current.dataset.sheetDragging = "";
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* Synthetic events lack capture. */
    }
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const point = drag.current;
    if (!point || point.pointer !== e.pointerId) return;
    const dy = e.clientY - point.clientY;
    const dx = Math.abs(e.clientX - point.clientX);
    if (dx > 16 && dx > Math.abs(dy)) {
      reset();
      return;
    }
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      dialog.current?.style.setProperty(
        "--ft-sheet-offset",
        Math.max(0, Math.min(dy, 180)) + "px",
      );
  }
  function end(e: PointerEvent<HTMLDivElement>) {
    const point = drag.current;
    if (!point || point.pointer !== e.pointerId) return;
    const dismiss = qualifySheetPull(point, e, Date.now());
    const el = dialog.current;
    if (
      !dismiss ||
      !el ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      reset();
      if (dismiss) el?.close();
      return;
    }
    drag.current = null;
    el.removeAttribute("data-sheet-dragging");
    el.dataset.sheetExiting = "";
    el.style.setProperty("--ft-sheet-offset", el.offsetHeight + 24 + "px");
    timer.current = window.setTimeout(() => {
      if (el.open && el.hasAttribute("data-sheet-exiting")) el.close();
    }, 165);
  }
  return (
    <div
      className="ft-sheet-grip"
      aria-hidden="true"
      data-no-swipe
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={reset}
      onLostPointerCapture={reset}
    >
      <span />
    </div>
  );
}
