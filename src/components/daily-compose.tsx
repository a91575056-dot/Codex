"use client";
import { useState } from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";
import type {
  AccountRow,
  CategoryRow,
  TransactionRow,
} from "@/lib/supabase/database.types";
import { TransactionForm } from "./transaction-form";
import { TransferForm } from "./operation-forms";
import Link from "next/link";

export type ComposeKind = "expense" | "income" | "transfer";
export function DailyCompose({
  accounts,
  categories,
  initialKind,
  requestId,
  repeat,
}: {
  accounts: AccountRow[];
  categories: CategoryRow[];
  initialKind: ComposeKind;
  requestId: string;
  repeat?: TransactionRow;
}) {
  const [kind, setKind] = useState(initialKind);
  if (!accounts.length)
    return (
      <p>
        Adaugă un cont în{" "}
        <Link className="text-link" href="/settings">
          Setări
        </Link>
        .
      </p>
    );
  const canTransfer = accounts.some((a, i) =>
    accounts.some((b, j) => i !== j && a.currency === b.currency),
  );
  const types = [
    ["expense", "Cheltuială", ArrowUpRight],
    ["income", "Venit", ArrowDownLeft],
    ["transfer", "Transfer", ArrowLeftRight],
  ] as const;
  return (
    <div className="ft-compose">
      <div className="ft-compose-types" role="group" aria-label="Ce adaugi?">
        {types.map(([id, label, Icon]) => (
          <button
            type="button"
            key={id}
            aria-pressed={kind === id}
            onClick={() => setKind(id)}
          >
            <Icon size={16} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>
      <div hidden={kind !== "expense"}>
        <TransactionForm
          compact
          initialKind="expense"
          accounts={accounts}
          categories={categories}
          repeat={repeat?.kind === "expense" ? repeat : undefined}
        />
      </div>
      <div hidden={kind !== "income"}>
        <TransactionForm
          compact
          initialKind="income"
          accounts={accounts}
          categories={categories}
          repeat={repeat?.kind === "income" ? repeat : undefined}
        />
      </div>
      <div hidden={kind !== "transfer"}>
        {canTransfer ? (
          <TransferForm
            compact
            accounts={accounts.filter((a) =>
              accounts.some((b) => a.id !== b.id && a.currency === b.currency),
            )}
            requestId={requestId}
          />
        ) : (
          <p className="ft-compose-help">
            Ai nevoie de două conturi în aceeași monedă. Le poți adăuga în{" "}
            <Link className="text-link" href="/settings">
              Setări
            </Link>
            .
          </p>
        )}
      </div>
    </div>
  );
}
