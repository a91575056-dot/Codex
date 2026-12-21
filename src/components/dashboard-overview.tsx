import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRight,
  ArrowLeftRight,
  ChartNoAxesCombined,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { money } from "@/lib/finance";
import type { FinanceData } from "@/types/finance";

export function DashboardOverview({
  data,
  demo = false,
  basePath = "",
}: {
  data: FinanceData;
  demo?: boolean;
  basePath?: string;
}) {
  const wallet = data.wallets?.MDL;
  const surplus = data.income - data.expenses;
  return (
    <section className="fin-overview" aria-label="Bilanț financiar">
      <div className="fin-balance stat-card">
        <div className="fin-balance-top">
          <span>
            <Wallet size={16} aria-hidden="true" /> Sold total
          </span>
          <span className="fin-balance-unit">MDL</span>
        </div>
        <strong className="fin-balance-value stat-value">
          {money(data.balance)}
        </strong>
        {wallet ? (
          <dl
            className="fin-balance-accounts"
            aria-label="Solduri separate MDL"
          >
            <div>
              <dt>Card</dt>
              <dd>{money(wallet.card)}</dd>
            </div>
            <div>
              <dt>Numerar</dt>
              <dd>{money(wallet.cash)}</dd>
            </div>
            {wallet.other !== 0 && (
              <div>
                <dt>Alte conturi</dt>
                <dd>{money(wallet.other)}</dd>
              </div>
            )}
          </dl>
        ) : (
          <p className="fin-balance-note">
            Soldul conturilor în lei moldovenești
          </p>
        )}
        <Link className="fin-balance-link" href={basePath + "/settings"}>
          Conturi și solduri <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
      <div className="fin-month">
        <div className="fin-month-header">
          <h2>Luna aceasta</h2>
          <span>MDL</span>
        </div>
        <dl className="fin-month-numbers">
          <div>
            <dt>
              <ArrowDownLeft size={15} aria-hidden="true" /> Venituri lunare
            </dt>
            <dd>{money(data.income)}</dd>
          </div>
          <div>
            <dt>
              <ArrowUpRight size={15} aria-hidden="true" /> Cheltuieli lunare
            </dt>
            <dd>{money(data.expenses)}</dd>
          </div>
          <div>
            <dt>Venituri minus cheltuieli</dt>
            <dd className={surplus < 0 ? "negative" : "positive"}>
              {money(surplus)}
            </dd>
          </div>
        </dl>
      </div>
      <div className={`fin-quick${demo ? " fin-quick-demo" : ""}`}>
        {demo ? (
          <>
            <Link href={basePath + "/transactions"}>
              <ArrowUpRight aria-hidden="true" /> Tranzacții
            </Link>
            <Link href={basePath + "/budgets"}>
              <Wallet aria-hidden="true" /> Bugete
            </Link>
          </>
        ) : (
          <>
            <Link href="/transactions?create=expense#transaction-form">
              <ArrowUpRight aria-hidden="true" /> Adaugă cheltuială
            </Link>
            <Link href="/transactions?create=income#transaction-form">
              <ArrowDownLeft aria-hidden="true" /> Adaugă venit
            </Link>
            <Link href="/transfers">
              <ArrowLeftRight aria-hidden="true" /> Transferuri
            </Link>
          </>
        )}
        <Link href={basePath + "/analytics"}>
          <ChartNoAxesCombined aria-hidden="true" /> Analize
        </Link>
      </div>
    </section>
  );
}
