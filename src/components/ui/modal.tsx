"use client";
import { useId, useRef, useEffect } from "react";
import { X } from "lucide-react";
import { Button } from "./button";
import { SwipeSheetHandle } from "../swipe-sheet-handle";
export function Modal({
  trigger,
  title,
  description,
  children,
  danger = false,
  initialOpen = false,
  sheet = false,
  triggerClassName,
  triggerContent,
  rowTrigger = false,
}: {
  trigger: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  danger?: boolean;
  initialOpen?: boolean;
  sheet?: boolean;
  triggerClassName?: string;
  triggerContent?: React.ReactNode;
  rowTrigger?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (initialOpen && !dialog.current?.open) dialog.current?.showModal();
  }, [initialOpen]);
  return (
    <>
      <Button
        ref={triggerRef}
        type="button"
        variant="outline"
        className={triggerClassName ?? (danger ? "negative" : "")}
        aria-haspopup="dialog"
        aria-label={trigger}
        data-row-trigger={rowTrigger ? "" : undefined}
        onClick={() => dialog.current?.showModal()}
      >
        {triggerContent ?? (rowTrigger ? null : trigger)}
      </Button>
      <dialog
        ref={dialog}
        className={sheet ? "dialog ft-sheet" : "dialog"}
        data-mobile-sheet={!danger ? "" : undefined}
        aria-labelledby={id}
        aria-describedby={description ? id + "-description" : undefined}
        onClose={(event) => {
          event.currentTarget.removeAttribute("data-sheet-exiting");
          event.currentTarget.style.removeProperty("--ft-sheet-offset");
          triggerRef.current?.focus();
        }}
        onClick={(e) => {
          if (
            e.target instanceof Element &&
            e.target.closest("[data-close-dialog]")
          ) {
            dialog.current?.close();
            return;
          }
          if (e.target === dialog.current) {
            const bounds = dialog.current.getBoundingClientRect();
            if (
              e.clientX < bounds.left ||
              e.clientX > bounds.right ||
              e.clientY < bounds.top ||
              e.clientY > bounds.bottom
            )
              dialog.current.close();
          }
        }}
      >
        {!danger && <SwipeSheetHandle dialog={dialog} />}
        <div className="dialog-head">
          <div>
            <h2 id={id}>{title}</h2>
            {description && <p id={id + "-description"}>{description}</p>}
          </div>
          <button
            className="dialog-close"
            type="button"
            aria-label="Închide dialogul"
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        <div className="dialog-body">{children}</div>
      </dialog>
    </>
  );
}
