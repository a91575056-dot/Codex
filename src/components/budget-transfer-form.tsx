"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { moveCategoryBudget } from "@/app/(workspace)/budgets/actions";
import {
  divideTransferAmount,
  parseTransferAmount,
} from "@/lib/budget-transfer";
import {
  beginContentSwipe,
  finishContentSwipe,
  type SwipeStart,
} from "@/lib/swipe-gesture";
import { money } from "@/lib/finance";
import { Button } from "./ui/button";

type Envelope = { id: string; name: string; available: number };
export function BudgetTransferForm({
  source,
  targets,
  currency,
  requestId,
}: {
  source: Envelope;
  targets: Envelope[];
  currency: "MDL" | "EUR";
  requestId: string;
}) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [review, setReview] = useState(false);
  const [state, action, pending] = useActionState(moveCategoryBudget, {});
  const detail = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const element = detail.current;
    const row = element?.closest("[data-envelope-swipe]");
    if (!element || !row) return;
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
      if (direction && !pending) element.open = direction === "left";
    };
    const cancel = () => {
      start = null;
    };
    row.addEventListener("touchstart", begin, { passive: true });
    row.addEventListener("touchend", end, { passive: true });
    row.addEventListener("touchcancel", cancel, { passive: true });
    return () => {
      row.removeEventListener("touchstart", begin);
      row.removeEventListener("touchend", end);
      row.removeEventListener("touchcancel", cancel);
    };
  }, [pending]);
  const amounts = targets.map((t) => parseTransferAmount(draft[t.id] ?? ""));
  const total = amounts.reduce<number>((sum, n) => sum + (n ?? 0), 0);
  const valid =
    !amounts.includes(null) && total > 0 && total <= source.available;
  const destinations = targets.flatMap((t, i) => {
    const amount_minor = amounts[i] ?? 0;
    return amount_minor > 0 ? [{ id: t.id, amount_minor }] : [];
  });
  const format = (n: number) => money(n / 100, currency);
  return (
    <details ref={detail} className="goal-detail">
      <summary>Mută buget</summary>
      <div className="form-grid">
        <p>
          Poți muta până la <strong>{format(source.available)}</strong> din{" "}
          {source.name}.
        </p>
        {!review && (
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const parts = divideTransferAmount(
                  source.available,
                  targets.length,
                );
                setDraft(
                  Object.fromEntries(
                    targets.map((t, i) => [
                      t.id,
                      parts[i] ? (parts[i] / 100).toFixed(2) : "",
                    ]),
                  ),
                );
              }}
            >
              Împarte tot egal între celelalte categorii
            </Button>
            {targets.map((t) => (
              <div
                key={t.id}
                className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end"
              >
                <label>
                  {t.name}
                  <input
                    autoComplete="off"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={draft[t.id] ?? ""}
                    onChange={(e) =>
                      setDraft({ ...draft, [t.id]: e.target.value })
                    }
                  />
                </label>
                <Button
                  type="button"
                  variant="outline"
                  aria-label={`Mută tot la ${t.name}`}
                  onClick={() =>
                    setDraft({ [t.id]: (source.available / 100).toFixed(2) })
                  }
                >
                  Tot aici
                </Button>
              </div>
            ))}
            {amounts.includes(null) && (
              <p role="alert">Introdu sume valide, cu maximum două zecimale.</p>
            )}
            {total > source.available && (
              <p role="alert">Suma depășește disponibilul.</p>
            )}
            <Button
              type="button"
              disabled={!valid}
              onClick={() => setReview(true)}
            >
              Vezi repartizarea
            </Button>
          </>
        )}
        {review && (
          <form action={action} className="form-grid">
            <input
              type="hidden"
              name="payload"
              value={JSON.stringify({
                source: source.id,
                request: requestId,
                expected: source.available,
                destinations,
              })}
            />
            <p>
              <strong>{source.name}:</strong> {format(source.available)} →{" "}
              {format(source.available - total)}
            </p>
            {targets.map((t, i) => {
              const value = amounts[i] ?? 0;
              return value > 0 ? (
                <p key={t.id}>
                  <strong>{t.name}:</strong> {format(t.available)} →{" "}
                  {format(t.available + value)}
                </p>
              ) : null;
            })}
            <p className="lab-help">
              Soldul contului și procentele rămân neschimbate. Nu se
              înregistrează nicio plată.
            </p>
            {state.error && (
              <p role="alert" className="form-error">
                {state.error}
              </p>
            )}
            {state.success && <p role="status">{state.success}</p>}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={pending || !!state.success}
                onClick={() => setReview(false)}
              >
                Înapoi
              </Button>
              <Button disabled={!valid || pending || !!state.success}>
                {pending ? "Se mută…" : "Confirmă mutarea"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </details>
  );
}
