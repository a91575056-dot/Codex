import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRight,
  ArrowLeftRight,
  ChartNoAxesCombined,
  Landmark,
  CreditCard,
  Banknote,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { money } from "@/lib/finance";
import type { FinanceData } from "@/types/finance";

function ActivityBars({ rows }: { rows: FinanceData["cashFlow"] }) {
  const windowRows = rows.slice(-5);
  const scale = Math.max(
    1,
    ...windowRows.flatMap((r) => [r.income, r.expenses]),
  );
  return (
    <div className="ft-studio-chart" aria-hidden="true">
      <div className="ft-studio-chart-legend">
        <span>Venituri</span>
        <span>Cheltuieli</span>
      </div>
      <div className="ft-studio-chart-bars">
        {windowRows.map((row, i) => (
          <div key={`${row.month}-${i}`} className="ft-studio-chart-month">
            <div>
              <span
                title={`Venituri: ${money(row.income)}`}
                style={{ height: `${Math.max(0, row.income / scale) * 100}%` }}
              />
              <span
                title={`Cheltuieli: ${money(row.expenses)}`}
                style={{
                  height: `${Math.max(0, row.expenses / scale) * 100}%`,
                }}
              />
            </div>
            <small>{row.month}</small>
          </div>
        ))}
      </div>
    </div>
  );
}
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
  const heroAmount = money(data.balance).replace(/\s+MDL$/u, "");
  return (
    <section
      className={`fin-overview ft-studio-overview ${demo ? "ft-studio-demo" : "ft-studio-connected"}`}
      aria-label="Bilanț financiar"
    >
      <div className="ft-studio-balance stat-card">
        <div className="ft-studio-balance-top">
          <span>
            <Landmark size={15} aria-hidden="true" /> Sold total
          </span>
          <Link href={basePath + "/settings"}>
            Conturi <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>
        <div className="ft-studio-balance-line">
          <strong className="ft-studio-balance-amount stat-value">
            {heroAmount}
            <span> MDL</span>
          </strong>
        </div>
        {wallet ? (
          <dl className="ft-studio-wallet" aria-label="Solduri separate MDL">
            <div>
              <dt>
                <CreditCard size={15} aria-hidden="true" /> Card
              </dt>
              <dd>{money(wallet.card)}</dd>
            </div>
            <div>
              <dt>
                <Banknote size={15} aria-hidden="true" /> Numerar
              </dt>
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
          <p className="ft-studio-wallet-note">
            Totalul conturilor în lei moldovenești
          </p>
        )}
      </div>
      <nav className="ft-studio-actions" aria-label="Acțiuni rapide pe panou">
        {demo ? (
          <>
            <Link
              className="ft-studio-primary"
              href={basePath + "/transactions"}
            >
              <ArrowUpRight aria-hidden="true" /> Tranzacții
            </Link>
            <Link href={basePath + "/budgets"}>
              Bugete <ArrowRight aria-hidden="true" />
            </Link>
          </>
        ) : (
          <>
            <Link
              className="ft-studio-primary"
              href="/transactions?create=expense#transaction-form"
            >
              <Plus aria-hidden="true" /> Adaugă cheltuială
            </Link>
            <Link href="/transactions?create=income#transaction-form">
              <ArrowDownLeft aria-hidden="true" /> Adaugă venit
            </Link>
            <Link href="/transfers">
              <ArrowLeftRight aria-hidden="true" /> Transferuri
            </Link>
          </>
        )}
      </nav>
      <div className="fin-month ft-studio-month">
        <div className="ft-studio-month-top">
          <h2>Luna aceasta</h2>
          <Link href={basePath + "/analytics"}>
            Analize <ChartNoAxesCombined size={15} aria-hidden="true" />
          </Link>
        </div>
        <div className="ft-studio-month-inner">
          <div className="ft-studio-net">
            <p>Venituri minus cheltuieli</p>
            <strong className={surplus < 0 ? "negative" : ""}>
              {money(surplus)}
            </strong>
          </div>
          {data.cashFlow.length > 0 && <ActivityBars rows={data.cashFlow} />}
        </div>
        <dl className="fin-month-numbers ft-studio-month-numbers">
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
        </dl>
      </div>
    </section>
  );
}
