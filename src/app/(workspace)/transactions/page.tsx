import { randomUUID } from "node:crypto";
import { DailyCompose, type ComposeKind } from "@/components/daily-compose";
import { ledgerDate, ledgerDays } from "@/lib/ledger-days";
import { TransactionSwipe } from "@/components/transaction-swipe";
import { ListFilter, ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { FinancialAmount, EmptyState } from "@/components/financial-ui";
import { paymentLabels } from "@/lib/payment";
import Link from "next/link";
import { supabaseConfig } from "@/lib/supabase/config";
import { getLedger } from "@/lib/supabase/repository";
import { financeRepository } from "@/lib/finance";
import { Heading, DemoNotice, Transactions } from "@/components/finance-view";
import {
  TransactionForm,
  DeleteTransaction,
} from "@/components/transaction-form";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { filterSchema } from "@/lib/transaction-validation";
export const instant = false;
export default async function TransactionPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!supabaseConfig())
    return (
      <>
        <Heading
          title="Tranzacții"
          description="Activitate demonstrativă, doar pentru citire."
        />
        <DemoNotice />
        <Transactions data={await financeRepository.getSnapshot()} full />
      </>
    );
  const ledger = await getLedger();
  const params = await searchParams;
  const repeat =
    typeof params.repeat === "string"
      ? ledger.transactions.find((t) => t.id === params.repeat)
      : undefined;
  const initialKind: ComposeKind =
    repeat?.kind ??
    (params.create === "income" || params.create === "transfer"
      ? params.create
      : "expense");
  const parsed = filterSchema.safeParse(params);
  const filters = parsed.success ? parsed.data : null;
  const names = new Map(ledger.categories.map((c) => [c.id, c.name]));
  const accountNames = new Map(ledger.accounts.map((a) => [a.id, a.name]));
  const matching = filters
    ? ledger.transactions.filter(
        (t) =>
          (!filters.q ||
            t.description
              .toLocaleLowerCase("ro")
              .includes(filters.q.toLocaleLowerCase("ro"))) &&
          (!filters.kind || t.kind === filters.kind) &&
          (!filters.category || t.category_id === filters.category) &&
          (!filters.from || t.occurred_on >= filters.from) &&
          (!filters.to || t.occurred_on <= filters.to),
      )
    : [];
  const sort =
    typeof params.sort === "string" &&
    ["date_desc", "date_asc", "amount_desc", "description"].includes(
      params.sort,
    )
      ? params.sort
      : "date_desc";
  const ordered = [...matching].sort((a, b) =>
    sort === "date_asc"
      ? a.occurred_on.localeCompare(b.occurred_on) || a.id.localeCompare(b.id)
      : sort === "amount_desc"
        ? b.amount_minor - a.amount_minor || a.id.localeCompare(b.id)
        : sort === "description"
          ? a.description.localeCompare(b.description, "ro")
          : b.occurred_on.localeCompare(a.occurred_on) ||
            a.id.localeCompare(b.id),
  );
  const currency =
    params.currency === "MDL" || params.currency === "EUR"
      ? params.currency
      : "";
  const currencyRows = ordered.filter(
    (t) =>
      !currency ||
      ledger.accounts.find((a) => a.id === t.account_id)?.currency === currency,
  );
  const pageCount = Math.max(1, Math.ceil(currencyRows.length / 25));
  const pageIndex = Math.min(
    pageCount,
    Math.max(
      1,
      typeof params.page === "string" && /^\d+$/.test(params.page)
        ? Number(params.page)
        : 1,
    ),
  );
  const rows = currencyRows.slice((pageIndex - 1) * 25, pageIndex * 25);
  const groups = ledgerDays(
    rows,
    (row) => row.occurred_on,
    sort.startsWith("date_"),
  );
  function pageHref(page: number) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params))
      if (
        typeof value === "string" &&
        key !== "page" &&
        key !== "create" &&
        key !== "repeat"
      )
        query.set(key, value);
    query.set("page", String(page));
    return "/transactions?" + query;
  }
  return (
    <>
      <Heading
        title="Tranzacții"
        description="Adaugă și gestionează veniturile și cheltuielile tale."
      />
      <Card
        id="transaction-form"
        className="mb-4 transaction-entry orbit-entry"
      >
        <CardHeader>
          <CardTitle>Adaugă o tranzacție</CardTitle>
        </CardHeader>
        <CardContent>
          {!ledger.accounts.length ? (
            <p role="alert">
              Nu ai conturi încă. Creează unul în pagina Setări.
            </p>
          ) : (
            <div className="entry-card-content">
              <p>
                Înregistrează încasările și plățile în moneda contului ales.
              </p>
              <Modal
                key={repeat?.id ?? String(params.create || "default")}
                initialOpen={
                  !!repeat ||
                  params.create === "add" ||
                  params.create === "income" ||
                  params.create === "expense" ||
                  params.create === "transfer"
                }
                trigger="Adaugă o tranzacție"
                title="Adaugă în FinTrack"
                sheet
              >
                <DailyCompose
                  accounts={ledger.accounts}
                  categories={ledger.categories}
                  initialKind={initialKind}
                  requestId={randomUUID()}
                  repeat={repeat}
                />
              </Modal>
            </div>
          )}
        </CardContent>
      </Card>
      <Card className="orbit-history">
        <CardHeader>
          <CardTitle>Tranzacțiile tale</CardTitle>
        </CardHeader>
        <CardContent>
          <details
            id="transaction-filters"
            className="orbit-filter-disclosure"
            open={
              !!(
                params.q ||
                params.kind ||
                params.category ||
                params.from ||
                params.to ||
                params.currency ||
                params.sort
              )
            }
          >
            <summary>
              <ListFilter size={17} aria-hidden="true" /> Caută și filtrează
            </summary>
            <form className="filter-form ft-filter" method="get">
              <label>
                Caută descriere
                <input name="q" maxLength={160} defaultValue={filters?.q} />
              </label>
              <label>
                Tip
                <select name="kind" defaultValue={filters?.kind}>
                  <option value="">Toate</option>
                  <option value="income">Venit</option>
                  <option value="expense">Cheltuială</option>
                </select>
              </label>
              <label>
                Categorie
                <select name="category" defaultValue={filters?.category}>
                  <option value="">Toate</option>
                  {ledger.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.kind === "income" ? "Venit" : "Cheltuială"}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                De la
                <input name="from" type="date" defaultValue={filters?.from} />
              </label>
              <label>
                Până la
                <input name="to" type="date" defaultValue={filters?.to} />
              </label>
              <label>
                Monedă
                <select name="currency" defaultValue={currency}>
                  <option value="">MDL și EUR</option>
                  <option value="MDL">MDL</option>
                  <option value="EUR">EUR</option>
                </select>
              </label>
              <label>
                Ordonare
                <select name="sort" defaultValue={sort}>
                  <option value="date_desc">Cele mai recente</option>
                  <option value="date_asc">Cele mai vechi</option>
                  <option value="description">Descriere A–Z</option>
                  <option value="amount_desc">
                    Sumă nominală descrescător
                  </option>
                </select>
              </label>
              <Button>Aplică filtrele</Button>
              <Link className="text-link" href="/transactions">
                Resetează
              </Link>
            </form>
          </details>
          {!parsed.success && (
            <p role="alert" className="form-error">
              Filtre invalide. Verifică intervalul de date și selecțiile.
            </p>
          )}
          <p className="my-4 text-muted-foreground">
            {currencyRows.length} tranzacții găsite. Sumele își păstrează
            moneda; nu se fac conversii.
          </p>
          {!rows.length ? (
            <EmptyState
              title="Nicio tranzacție pentru această selecție"
              description="Încearcă alt interval sau elimină filtrele. Poți adăuga un venit sau o cheltuială din formularul de mai sus."
            />
          ) : (
            <div className="ft-ledger">
              {groups.map(({ day, rows: entries }) => (
                <section
                  key={day}
                  className="ft-ledger-group"
                  aria-label={day ? ledgerDate(day) : "Rezultate sortate"}
                >
                  {day && (
                    <h3 className="ft-ledger-date">
                      <time dateTime={day}>{ledgerDate(day)}</time>
                    </h3>
                  )}
                  <ul className="ft-ledger-list">
                    {entries.map((t) => (
                      <li
                        key={t.id}
                        className="ft-ledger-row"
                        data-transaction-swipe
                      >
                        <span
                          className={`orbit-ledger-icon ${t.kind}`}
                          aria-hidden="true"
                        >
                          {t.kind === "income" ? (
                            <ArrowDownLeft size={17} />
                          ) : (
                            <ArrowUpRight size={17} />
                          )}
                        </span>
                        <div className="ft-ledger-copy">
                          <h2>{t.description}</h2>
                          <p>
                            {[
                              names.get(t.category_id),
                              accountNames.get(t.account_id),
                              !day && ledgerDate(t.occurred_on),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                        <div className="ft-ledger-amount">
                          <FinancialAmount
                            value={
                              ((t.kind === "income" ? 1 : -1) *
                                t.amount_minor) /
                              100
                            }
                            currency={
                              ledger.accounts.find((a) => a.id === t.account_id)
                                ?.currency
                            }
                            signed
                          />
                        </div>
                        <TransactionSwipe>
                          <Modal
                            trigger="Editează tranzacția"
                            title="Editează tranzacția"
                            description={t.description}
                            sheet
                            iconTrigger
                          >
                            <p className="ft-ledger-detail">
                              {ledgerDate(t.occurred_on)} ·{" "}
                              {paymentLabels[t.payment_method]}
                            </p>
                            <TransactionForm
                              key={
                                t.id +
                                t.created_at +
                                t.description +
                                t.amount_minor
                              }
                              accounts={ledger.accounts}
                              categories={ledger.categories}
                              transaction={t}
                            />
                            <div className="ft-ledger-secondary">
                              <Link
                                className="text-link"
                                data-close-dialog
                                href={`/transactions?repeat=${t.id}#transaction-form`}
                              >
                                Repetă tranzacția
                              </Link>
                              <DeleteTransaction id={t.id} />
                            </div>
                          </Modal>
                        </TransactionSwipe>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
          <div className="pagination">
            <span>
              Pagina {pageIndex} din {pageCount} · maximum 25 pe pagină
            </span>
            <div>
              {pageIndex > 1 ? (
                <Button asChild variant="outline">
                  <Link href={pageHref(pageIndex - 1)}>Înapoi</Link>
                </Button>
              ) : (
                <Button variant="outline" disabled>
                  Înapoi
                </Button>
              )}
              {pageIndex < pageCount ? (
                <Button asChild variant="outline">
                  <Link href={pageHref(pageIndex + 1)}>Înainte</Link>
                </Button>
              ) : (
                <Button variant="outline" disabled>
                  Înainte
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
