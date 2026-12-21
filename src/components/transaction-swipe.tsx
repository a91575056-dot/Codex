"use client";

import { useEffect, useRef, useState, type TouchEvent } from "react";
import { PencilLine } from "lucide-react";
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
  deleteAction,
}: {
  face: React.ReactNode;
  children: React.ReactNode;
  deleteAction: React.ReactNode;
}) {
  const [revealed, setRevealed] = useState(false);
  const row = useRef<HTMLLIElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const gesture = useRef<DragTrack | null>(null);
  const press = useRef<number | null>(null);
  const ignoreTapUntil = useRef(0);
  function stopPress() {
    if (press.current !== null) window.clearTimeout(press.current);
    press.current = null;
  }
  function settle() {
    stopPress();
    gesture.current = null;
    row.current?.removeAttribute("data-swiping");
    row.current?.style.removeProperty("--ft-row-progress");
    row.current?.style.removeProperty("--ft-row-translate");
  }
  function reveal() {
    if (document.querySelector("dialog[open]")) return;
    window.dispatchEvent(
      new CustomEvent("fintrack-row-reveal", { detail: row.current }),
    );
    setRevealed(true);
  }
  function edit() {
    setRevealed(false);
    row.current
      ?.querySelector<HTMLButtonElement>("[data-row-trigger]")
      ?.click();
  }
  function start(e: TouchEvent<HTMLLIElement>) {
    settle();
    ignoreTapUntil.current = 0;
    if (
      e.touches.length !== 1 ||
      document.querySelector("dialog[open]") ||
      !(e.target instanceof Element) ||
      !e.target.closest(".ft-row-face")
    )
      return;
    const touch = e.touches[0];
    const target = e.target.closest("[data-row-trigger]") ? null : e.target;
    const initial = beginContentSwipe(
      touch,
      Date.now(),
      window.innerWidth,
      target,
    );
    if (!initial) return;
    gesture.current = { ...initial, finger: touch.identifier, axis: null };
    if (!revealed) {
      press.current = window.setTimeout(() => {
        if (!gesture.current || gesture.current.axis) return;
        settle();
        ignoreTapUntil.current = Date.now() + 650;
        reveal();
      }, 480);
    }
  }
  function move(e: TouchEvent<HTMLLIElement>) {
    const g = gesture.current,
      el = row.current;
    if (!g || !el) return;
    if (e.touches.length !== 1 || e.touches[0].identifier !== g.finger) {
      settle();
      return;
    }
    const point = e.touches[0],
      was = g.axis;
    if (Math.hypot(point.clientX - g.clientX, point.clientY - g.clientY) >= 8)
      stopPress();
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
    const width = actions.current?.offsetWidth || 124;
    const amount = dragWithResistance(
      (revealed ? -width : 0) + point.clientX - g.clientX,
      -width,
      0,
    );
    el.style.setProperty(
      "--ft-row-progress",
      String(Math.min(1, Math.max(0, -amount / width))),
    );
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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
    if (direction === "left") reveal();
    else setRevealed(false);
  }
  useEffect(() => {
    const closeOthers = (raw: Event) => {
      if (
        (raw as CustomEvent<Element>).detail !== row.current &&
        !document.querySelector("dialog[open]")
      )
        setRevealed(false);
    };
    window.addEventListener("fintrack-row-reveal", closeOthers);
    return () => {
      window.removeEventListener("fintrack-row-reveal", closeOthers);
      if (press.current !== null) window.clearTimeout(press.current);
    };
  }, []);
  useEffect(() => {
    if (!revealed) return;
    const close = (e: PointerEvent) => {
      if (
        !document.querySelector("dialog[open]") &&
        e.target instanceof Node &&
        !row.current?.contains(e.target)
      )
        setRevealed(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      setRevealed(false);
      if (actions.current?.contains(document.activeElement))
        row.current
          ?.querySelector<HTMLButtonElement>("[data-row-trigger]")
          ?.focus();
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
      onContextMenu={(e) => {
        if (
          !(e.target instanceof Element) ||
          !e.target.closest("[data-row-trigger]")
        )
          return;
        e.preventDefault();
        settle();
        reveal();
      }}
      onClickCapture={(e) => {
        if (
          e.detail === 0 ||
          !(e.target instanceof Element) ||
          !e.target.closest("[data-row-trigger]")
        )
          return;
        if (Date.now() < ignoreTapUntil.current || revealed) {
          e.preventDefault();
          e.stopPropagation();
          if (Date.now() >= ignoreTapUntil.current) setRevealed(false);
        }
      }}
    >
      <div className="ft-row-face ft-ledger-row">
        {face}
        <div className="ft-full-row-control">{children}</div>
      </div>
      <div
        ref={actions}
        className="ft-row-action-tray"
        aria-hidden={!revealed}
        inert={!revealed}
        role="group"
        aria-label="Acțiuni pentru tranzacție"
      >
        <button
          type="button"
          className="ft-round-action ft-round-edit"
          aria-label="Editează"
          onClick={edit}
        >
          <PencilLine size={20} aria-hidden="true" />
        </button>
        {deleteAction}
      </div>
    </li>
  );
}
