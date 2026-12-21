"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PencilLine, RotateCcw } from "lucide-react";
import {
  beginContentSwipe,
  finishContentSwipe,
  type SwipeStart,
} from "@/lib/swipe-gesture";

export function TransactionSwipe({
  children,
  repeatHref,
}: {
  children: React.ReactNode;
  repeatHref: string;
}) {
  const controls = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(false);
  function edit() {
    setRevealed(false);
    controls.current
      ?.querySelector<HTMLButtonElement>("button[aria-haspopup='dialog']")
      ?.click();
  }
  useEffect(() => {
    const current = controls.current;
    const row = current?.closest("[data-transaction-swipe]");
    if (!current || !row) return;
    let start: SwipeStart | null = null;
    let ignoreTapUntil = 0;
    const begin = (raw: Event) => {
      const e = raw as TouchEvent;
      ignoreTapUntil = 0;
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
      if (!direction || document.querySelector("dialog[open]")) return;
      ignoreTapUntil = Date.now() + 350;
      if (direction === "left")
        window.dispatchEvent(
          new CustomEvent("fintrack-row-reveal", { detail: row }),
        );
      setRevealed(direction === "left");
    };
    const tap = (raw: Event) => {
      if (
        !(raw.target instanceof Element) ||
        !raw.target.closest(
          ".ft-ledger-copy, .ft-ledger-amount, .orbit-ledger-icon",
        ) ||
        Date.now() < ignoreTapUntil ||
        window.getSelection()?.toString() ||
        document.querySelector("dialog[open]")
      )
        return;
      setRevealed(false);
      current
        .querySelector<HTMLButtonElement>("button[aria-haspopup='dialog']")
        ?.click();
    };
    const closeOthers = (raw: Event) => {
      if ((raw as CustomEvent<Element>).detail !== row) setRevealed(false);
    };
    const cancel = () => {
      start = null;
    };
    row.addEventListener("click", tap);
    row.addEventListener("touchstart", begin, { passive: true });
    row.addEventListener("touchend", end, { passive: true });
    row.addEventListener("touchcancel", cancel, { passive: true });
    window.addEventListener("fintrack-row-reveal", closeOthers);
    return () => {
      row.removeEventListener("click", tap);
      row.removeEventListener("touchstart", begin);
      row.removeEventListener("touchend", end);
      row.removeEventListener("touchcancel", cancel);
      window.removeEventListener("fintrack-row-reveal", closeOthers);
    };
  }, []);
  useEffect(() => {
    if (!revealed) return;
    const close = (e: PointerEvent) => {
      if (
        e.target instanceof Node &&
        !controls.current?.parentElement?.contains(e.target)
      )
        setRevealed(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setRevealed(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", key);
    };
  }, [revealed]);
  return (
    <>
      <div ref={controls} className="row-actions">
        {children}
      </div>
      {revealed && (
        <div
          className="ft-row-quick-actions"
          data-no-swipe
          role="group"
          aria-label="Acțiuni pentru tranzacție"
        >
          <button type="button" onClick={edit}>
            <PencilLine size={16} aria-hidden="true" /> Editează
          </button>
          <Link href={repeatHref} onClick={() => setRevealed(false)}>
            <RotateCcw size={16} aria-hidden="true" /> Repetă
          </Link>
        </div>
      )}
    </>
  );
}
