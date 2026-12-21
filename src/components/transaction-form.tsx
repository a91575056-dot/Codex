"use client";
import { Trash2 } from "lucide-react";
import { matchesPaymentMethod } from "@/lib/wallets";
import Link from "next/link";
import { Modal } from "./ui/modal";
import { useActionState, useState } from "react";
import {
  saveTransaction,
  deleteTransaction,
} from "@/app/(workspace)/transactions/actions";
import type {
  AccountRow,
  CategoryRow,
  TransactionRow,
} from "@/lib/supabase/database.types";
import { Button } from "./ui/button";
export function TransactionForm({
  accounts,
  categories,
  transaction,
  initialKind = "expense",
  compact = false,
  repeat,
}: {
  accounts: AccountRow[];
  categories: CategoryRow[];
  transaction?: TransactionRow;
  initialKind?: "income" | "expense";
  compact?: boolean;
  repeat?: TransactionRow;
}) {
  const seed = transaction ?? repeat;
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const [kind, setKind] = useState<"income" | "expense">(
    seed?.kind || initialKind,
  );
  const [fields, setFields] = useState({
    description: seed?.description || "",
    amount: seed ? (seed.amount_minor / 100).toFixed(2) : "",
    account_id: seed?.account_id || accounts[0]?.id || "",
    category_id: seed?.category_id || "",
    payment_method:
      seed?.payment_method ||
      (accounts[0]?.account_type === "cash" ||
      accounts[0]?.account_type === "card"
        ? accounts[0].account_type
        : "unspecified"),
    occurred_on:
      transaction?.occurred_on ||
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Chisinau",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date()),
  });
  function change(name: keyof typeof fields, value: string) {
    setFields((current) => {
      const next = { ...current, [name]: value };
      if (name === "account_id") {
        const type = accounts.find((a) => a.id === value)?.account_type;
        if (type === "cash" || type === "card") next.payment_method = type;
      }
      if (name === "payment_method") {
        const selected = accounts.find((a) => a.id === current.account_id);
        if (!selected || !matchesPaymentMethod(selected, value))
          next.account_id =
            accounts.find(
              (a) =>
                a.currency === selected?.currency &&
                matchesPaymentMethod(a, value),
            )?.id ||
            (compact
              ? accounts.find((a) => matchesPaymentMethod(a, value))?.id
              : "") ||
            "";
      }
      return next;
    });
  }
  const [state, action, pending] = useActionState(
    async (previous: Parameters<typeof saveTransaction>[0], form: FormData) => {
      if (compact && !String(form.get("description") ?? "").trim()) {
        const category = categories.find(
          (c) => c.id === form.get("category_id"),
        );
        if (category) form.set("description", category.name);
      }
      const result = await saveTransaction(previous, form);
      if (result.success && !transaction)
        setFields((current) => ({
          ...current,
          description: "",
          amount: "",
          category_id: "",
        }));
      setFormVersion((version) => version + 1);
      return result;
    },
    {},
  );
  const amountLabel = `Sumă (${accounts.find((a) => a.id === fields.account_id)?.currency || "MDL"})`;
  const eligible = categories.filter((category) => category.kind === kind);
  if (compact)
    return (
      <form action={action} className="ft-compose-form">
        <input type="hidden" name="kind" value={kind} />
        <fieldset disabled={pending} className="ft-compose-fields">
          <label className="ft-compose-amount">
            {amountLabel}
            <input
              name="amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              pattern="[0-9]{1,10}([.,][0-9]{1,2})?"
              value={fields.amount}
              onChange={(e) => change("amount", e.target.value)}
              required
            />
          </label>
          <fieldset className="ft-compose-choice ft-compose-payment">
            <legend>Metoda de plată</legend>
            {(
              [
                ["card", "Card"],
                ["cash", "Numerar"],
                ["unspecified", "Altă metodă"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={fields.payment_method === value}
                disabled={!accounts.some((a) => matchesPaymentMethod(a, value))}
                onClick={() => change("payment_method", value)}
              >
                {label}
              </button>
            ))}
          </fieldset>
          <input
            type="hidden"
            name="payment_method"
            value={fields.payment_method}
          />
          <label className="ft-compose-select">
            Cont
            <select
              name="account_id"
              value={fields.account_id}
              onChange={(e) => change("account_id", e.target.value)}
              required
            >
              <option value="" disabled>
                Alege contul
              </option>
              {accounts
                .filter((a) => matchesPaymentMethod(a, fields.payment_method))
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} · {a.currency}
                  </option>
                ))}
            </select>
          </label>
          {eligible.length > 8 ? (
            <label className="ft-compose-select">
              Categorie
              <select
                name="category_id"
                required
                value={fields.category_id}
                onChange={(e) => change("category_id", e.target.value)}
              >
                <option value="" disabled>
                  Alege categoria
                </option>
                {eligible.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <fieldset className="ft-compose-choice">
              <legend>Categorie</legend>
              <input
                type="hidden"
                name="category_id"
                value={fields.category_id}
              />
              {eligible.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={fields.category_id === c.id}
                  onClick={() => change("category_id", c.id)}
                >
                  {c.name}
                </button>
              ))}
              {!eligible.length && (
                <Link href="/settings">Adaugă o categorie în Setări</Link>
              )}
            </fieldset>
          )}
          <details
            className="ft-compose-details"
            open={detailsOpen}
            onToggle={(e) => setDetailsOpen(e.currentTarget.open)}
          >
            <summary>Detalii · {fields.occurred_on}</summary>
            <label>
              Descriere (opțională)
              <input
                name="description"
                maxLength={160}
                value={fields.description}
                onChange={(e) => change("description", e.target.value)}
              />
            </label>
            <label>
              Dată
              <input
                name="occurred_on"
                type="date"
                min="1900-01-01"
                max="2100-12-31"
                required
                value={fields.occurred_on}
                onChange={(e) => change("occurred_on", e.target.value)}
              />
            </label>
          </details>
        </fieldset>
        {state.error && (
          <p role="alert" className="form-error">
            {state.error}
          </p>
        )}
        {state.success && (
          <p role="status" className="form-success">
            {state.success}
          </p>
        )}
        <Button
          disabled={
            pending ||
            !fields.account_id ||
            !fields.category_id ||
            !fields.amount
          }
        >
          {pending
            ? "Se salvează…"
            : kind === "expense"
              ? "Salvează cheltuiala"
              : "Salvează venitul"}
        </Button>
      </form>
    );
  return (
    <form key={formVersion} action={action} className="form-grid">
      <p className="transaction-hint">
        {kind === "income"
          ? "Înregistrează o încasare: salariu, freelancing sau alte venituri. Suma se adaugă la contul ales și la veniturile lunii datei selectate."
          : "Înregistrează o plată. Suma se scade din contul ales și intră în cheltuielile lunii datei selectate."}
      </p>
      <fieldset disabled={pending} className="transaction-fields form-grid">
        <input type="hidden" name="id" value={transaction?.id || ""} />
        <label>
          Descriere
          <input
            name="description"
            value={fields.description}
            onChange={(e) => change("description", e.target.value)}
            required
            maxLength={160}
          />
        </label>
        <div className="form-columns">
          <label>
            Tip
            <select
              name="kind"
              value={kind}
              onChange={(e) => {
                setKind(e.target.value as typeof kind);
                change("category_id", "");
              }}
            >
              <option value="expense">Cheltuială</option>
              <option value="income">Venit</option>
            </select>
          </label>
          <label>
            Sumă (
            {accounts.find((a) => a.id === fields.account_id)?.currency ||
              "MDL"}
            )
            <input
              name="amount"
              inputMode="decimal"
              placeholder="0,00"
              value={fields.amount}
              onChange={(e) => change("amount", e.target.value)}
              pattern="[0-9]{1,10}([.,][0-9]{1,2})?"
              required
            />
          </label>
          <label>
            Cont
            <select
              name="account_id"
              value={fields.account_id}
              onChange={(e) => change("account_id", e.target.value)}
              required
            >
              <option value="" disabled>
                Alege contul
              </option>
              {accounts
                .filter((a) => matchesPaymentMethod(a, fields.payment_method))
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} · {a.currency}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Categorie
            <select
              key={kind}
              name="category_id"
              value={fields.category_id}
              onChange={(e) => change("category_id", e.target.value)}
              required
            >
              <option value="" disabled>
                Selectează categoria
              </option>
              {categories
                .filter((c) => c.kind === kind)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Metoda de plată
            <select
              name="payment_method"
              value={fields.payment_method}
              onChange={(e) => change("payment_method", e.target.value)}
            >
              <option value="unspecified">Nespecificat</option>
              <option value="cash">Cash</option>
              <option value="card">Card</option>
            </select>
          </label>
          <label>
            Dată
            <input
              type="date"
              name="occurred_on"
              min="1900-01-01"
              max="2100-12-31"
              value={fields.occurred_on}
              onChange={(e) => change("occurred_on", e.target.value)}
              required
            />
          </label>
        </div>
      </fieldset>
      {!categories.some((category) => category.kind === kind) && (
        <p className="form-error" role="status">
          Nu ai categorii pentru {kind === "income" ? "venituri" : "cheltuieli"}
          .{" "}
          <Link className="text-link" href="/settings">
            Adaugă o categorie în Setări
          </Link>
          .
        </p>
      )}
      {state.error && (
        <p role="alert" className="form-error">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="form-success">
          {state.success}
        </p>
      )}
      <Button
        disabled={
          pending ||
          !accounts.length ||
          !categories.some((category) => category.kind === kind)
        }
      >
        {pending
          ? "Se salvează…"
          : transaction
            ? "Salvează modificările"
            : "Adaugă tranzacția"}
      </Button>
    </form>
  );
}
export function DeleteTransaction({
  id,
  round = false,
}: {
  id: string;
  round?: boolean;
}) {
  const [state, action, pending] = useActionState(deleteTransaction, {});
  return (
    <Modal
      trigger="Șterge tranzacția"
      title="Șterge tranzacția?"
      description="Înregistrarea va fi eliminată definitiv din cont și din calculele asociate."
      danger
      triggerClassName={round ? "ft-round-action ft-round-delete" : undefined}
      triggerContent={
        round ? <Trash2 size={21} aria-hidden="true" /> : undefined
      }
    >
      <form action={action} className="form-grid">
        <input type="hidden" name="id" value={id} />
        <p>Această acțiune șterge definitiv tranzacția.</p>
        <label className="confirm-label">
          <input type="checkbox" name="confirm" value="yes" required /> Confirm
          ștergerea
        </label>
        {state.error && (
          <p role="alert" className="form-error">
            {state.error}
          </p>
        )}
        {state.success && <p role="status">{state.success}</p>}
        <Button variant="danger" disabled={pending}>
          {pending ? "Se șterge…" : "Șterge definitiv"}
        </Button>
      </form>
    </Modal>
  );
}
