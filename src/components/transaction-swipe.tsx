"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type TouchEvent } from "react";
import { PencilLine, RotateCcw } from "lucide-react";
import {
  beginContentSwipe,
  dragAxis,
  dragWithResistance,
  releaseDrag,
  type DragTrack,
} from "@/lib/swipe-gesture";

export function TransactionSwipe({
  face,
  children,
  repeatHref,
}: {
  face: React.ReactNode;
  children: React.ReactNode;
  repeatHref: string;
}) {
  const [revealed, setRevealed] = useState(false);
  const row = useRef<HTMLLIElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const editControls = useRef<HTMLDivElement>(null);
  const gesture = useRef<DragTrack | null>(null);
  const ignoreTapUntil = useRef(0);
  function settle() {
    gesture.current = null;
    row.current?.removeAttribute("data-swiping");
    row.current?.style.removeProperty("--ft-row-progress");
    row.current?.style.removeProperty("--ft-row-translate");
  }
  function edit() {
    setRevealed(false);
    editControls.current
      ?.querySelector<HTMLButtonElement>("button[aria-haspopup='dialog']")
      ?.click();
  }
  function start(e: TouchEvent<HTMLLIElement>) {
    settle();
    ignoreTapUntil.current = 0;
    if (
      e.touches.length !== 1 ||
      document.querySelector("dialog[open]") ||
      (e.target instanceof Element && !e.target.closest(".ft-row-face"))
    )
      return;
    const touch = e.touches[0];
    const initial = beginContentSwipe(
      touch,
      Date.now(),
      window.innerWidth,
      e.target,
    );
    if (initial)
      gesture.current = { ...initial, finger: touch.identifier, axis: null };
  }
  function move(e: TouchEvent<HTMLLIElement>) {
    const g = gesture.current,
      el = row.current;
    if (!g || !el) return;
    if (e.touches.length !== 1 || e.touches[0].identifier !== g.finger) {
      settle();
      return;
    }
    const point = e.touches[0];
    const was = g.axis;
    g.axis = dragAxis(g, point, g.axis);
    if (g.axis === "y") {
      settle();
      return;
    }
    if (g.axis !== "x") return;
    if (!was)
      window.dispatchEvent(
        new CustomEvent("fintrack-row-reveal", { detail: el }),
      );
    const width = actions.current?.offsetWidth || 142;
    const amount = dragWithResistance(
      (revealed ? -width : 0) + point.clientX - g.clientX,
      -width,
      0,
    );
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty(
        "--ft-row-progress",
        String(Math.min(1, Math.max(0, -amount / width))),
      );
      return;
    }
    el.dataset.swiping = "";
    el.style.setProperty("--ft-row-translate", amount + "px");
  }
  function end(e: TouchEvent<HTMLLIElement>) {
    const g = gesture.current,
      point = e.changedTouches[0];
    const direction =
      g && e.changedTouches.length === 1 && point.identifier === g.finger
        ? releaseDrag(g, point, Date.now())
        : null;
    if (g?.axis === "x" || direction) ignoreTapUntil.current = Date.now() + 380;
    settle();
    if (!direction || document.querySelector("dialog[open]")) return;
    if (direction === "left")
      window.dispatchEvent(
        new CustomEvent("fintrack-row-reveal", { detail: row.current }),
      );
    setRevealed(direction === "left");
  }
  useEffect(() => {
    const closeOthers = (raw: Event) => {
      if ((raw as CustomEvent<Element>).detail !== row.current)
        setRevealed(false);
    };
    window.addEventListener("fintrack-row-reveal", closeOthers);
    return () => window.removeEventListener("fintrack-row-reveal", closeOthers);
  }, []);
  useEffect(() => {
    if (!revealed) return;
    const close = (e: PointerEvent) => {
      if (e.target instanceof Node && !row.current?.contains(e.target))
        setRevealed(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setRevealed(false);
        if (actions.current?.contains(document.activeElement))
          editControls.current
            ?.querySelector<HTMLButtonElement>("button[aria-haspopup='dialog']")
            ?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", key);
    };
  }, [revealed]);
  return (
    <li
      className="ft-touch-row"
      data-transaction-swipe
      data-revealed={revealed ? "" : undefined}
      ref={row}
      onTouchStart={start}
      onTouchMove={move}
      onTouchEnd={end}
      onTouchCancel={settle}
      onClickCapture={(e) => {
        if (
          e.detail > 0 &&
          Date.now() < ignoreTapUntil.current &&
          e.target instanceof Element &&
          e.target.closest(".ft-row-face")
        ) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      <div
        ref={actions}
        className="ft-row-action-tray"
        aria-hidden={!revealed}
        inert={!revealed}
        role="group"
        aria-label="Acțiuni pentru tranzacție"
      >
        <button type="button" onClick={edit}>
          <PencilLine size={17} aria-hidden="true" />
          Editează
        </button>
        <Link href={repeatHref} onClick={() => setRevealed(false)}>
          <RotateCcw size={17} aria-hidden="true" />
          Repetă
        </Link>
      </div>
      <div
        className="ft-row-face ft-ledger-row"
        onClick={(e) => {
          if (
            !(e.target instanceof Element) ||
            !e.target.closest(
              ".ft-ledger-copy, .ft-ledger-amount, .orbit-ledger-icon",
            ) ||
            window.getSelection()?.toString() ||
            document.querySelector("dialog[open]")
          )
            return;
          if (revealed) setRevealed(false);
          else edit();
        }}
      >
        {face}
        <div ref={editControls} className="row-actions">
          {children}
        </div>
      </div>
    </li>
  );
}
