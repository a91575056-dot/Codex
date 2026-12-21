import { randomUUID } from "node:crypto";
import {
  InvestEnvelopeForm,
  type EnvelopeAccount,
} from "./invest-envelope-form";
import Link from "next/link";
import { ChartNoAxesCombined, ShieldCheck, Wallet } from "lucide-react";
import { BudgetTransferForm } from "./budget-transfer-form";
import type { EnvelopeBalance } from "@/lib/envelopes";
import { money } from "@/lib/finance";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
export function EnvelopeCards({
  balances,
  accounts = [],
  allowBudgetTransfer = false,
  daily = false,
}: {
  balances: EnvelopeBalance[];
  accounts?: EnvelopeAccount[];
  allowBudgetTransfer?: boolean;
  daily?: boolean;
}) {
  return (
    <div className="goal-grid envelope-grid ft-studio-ledger ft-orbit-pockets">
      {balances.map((b) => (
        <Card key={b.id} className="fin-envelope" data-swipe-disclosure>
          <CardHeader className="fin-envelope-summary">
            <div className="fin-envelope-title">
              <span
                className={`fin-envelope-icon ${b.kind}`}
                aria-hidden="true"
              >
                {b.kind === "investment" ? (
                  <ChartNoAxesCombined size={17} />
                ) : b.kind === "emergency" ? (
                  <ShieldCheck size={17} />
                ) : (
                  <Wallet size={17} />
                )}
              </span>
              <div>
                <CardTitle>{b.name}</CardTitle>
                <span className="fin-envelope-label">
                  {b.percent}% din venit{!b.enabled ? " · În pauză" : ""}
                </span>
              </div>
            </div>
            <div className="fin-envelope-amount">
              <strong
                className={`stat-value ${b.available < 0 ? "negative" : ""}`}
              >
                {money(b.available / 100, b.currency)}
              </strong>
              <span className="fin-envelope-label">
                {b.available < 0 ? "Depășit" : "Disponibil"}
              </span>
            </div>
          </CardHeader>
          <CardContent className="fin-envelope-actions">
            <details className="fin-envelope-details">
              <summary>Detalii buget</summary>
              <dl>
                <div>
                  <dt>Alocat</dt>
                  <dd>{money(b.funded / 100, b.currency)}</dd>
                </div>
                <div>
                  <dt>
                    {b.kind === "investment"
                      ? "Investiții înregistrate"
                      : b.kind === "emergency"
                        ? "Utilizat din fond"
                        : "Cheltuit"}
                  </dt>
                  <dd>{money(b.spent / 100, b.currency)}</dd>
                </div>
                {!!b.reconciliation && (
                  <div>
                    <dt>Corecție</dt>
                    <dd>{money(b.reconciliation / 100, b.currency)}</dd>
                  </div>
                )}
              </dl>
              {b.isFallback && (
                <p className="lab-help">
                  Include și cheltuielile din categoriile fără buget separat.
                </p>
              )}
            </details>
            {allowBudgetTransfer &&
              b.available > 0 &&
              balances.some(
                (to) => to.plan_id === b.plan_id && to.id !== b.id,
              ) && (
                <BudgetTransferForm
                  key={`${b.id}:${b.available}`}
                  source={b}
                  targets={balances.filter(
                    (to) => to.plan_id === b.plan_id && to.id !== b.id,
                  )}
                  currency={b.currency}
                  requestId={randomUUID()}
                />
              )}
            {!daily && b.kind === "investment" && b.available > 0 && (
              <InvestEnvelopeForm
                key={`${b.id}:${b.available}:${b.spent}`}
                ruleId={b.id}
                amount={b.available}
                currency={b.currency}
                accounts={accounts}
                requestId={randomUUID()}
              />
            )}
            {!daily && b.kind === "investment" && b.available === 0 && (
              <p className="lab-help">
                Bugetul se alimentează la următoarea încasare.
              </p>
            )}
            {b.available < 0 && (
              <p className="form-error">
                Depășire: următoarele alocări vor acoperi mai întâi această
                diferență.
              </p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
export function DashboardEnvelopes({
  balances,
  accounts = [],
}: {
  balances: EnvelopeBalance[];
  accounts?: EnvelopeAccount[];
}) {
  return (
    <section className="dashboard-tools" aria-labelledby="envelopes-title">
      <div className="fin-section-header">
        <h2 className="overview-heading" id="envelopes-title">
          Bugete pe categorii
        </h2>
        <Link className="text-link" href="/budgets#automatic-budgets">
          Vezi bugetele
        </Link>
      </div>
      {!balances.length ? (
        <p>
          Activează împărțirea automată a veniturilor în bugete, investiții și
          fond de urgență.
        </p>
      ) : (
        <>
          <p className="lab-help mb-4">
            Banii necheltuiți se reportează. MDL și EUR rămân separat; sumele
            rezervate sunt deja incluse în soldul conturilor.
          </p>
          <EnvelopeCards balances={balances} accounts={accounts} />
        </>
      )}
      <Link className="text-link" href="/settings#budget-percentages">
        Setează procentele bugetelor
      </Link>
    </section>
  );
}
