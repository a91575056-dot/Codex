import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ChartNoAxesCombined,
  Landmark,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { OrbitBalance } from "./orbit-balance";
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
  const surplus = data.income - data.expenses;
  return (
    <section
      className={`fin-overview ft-studio-overview ft-orbit-overview ${demo ? "ft-studio-demo" : "ft-studio-connected"}`}
      aria-label="Bilanț financiar"
    >
      <OrbitBalance
        balance={data.balance}
        wallets={data.wallets}
        settingsHref={basePath + "/settings"}
      >
        <nav className="ft-orbit-actions" aria-label="Acțiuni rapide pe panou">
          {demo ? (
            <>
              <Link href={basePath + "/transactions"}>
                <span>
                  <ArrowUpRight aria-hidden="true" />
                </span>
                Tranzacții
              </Link>
              <Link href={basePath + "/budgets"}>
                <span>
                  <Landmark aria-hidden="true" />
                </span>
                Bugete
              </Link>
            </>
          ) : (
            <>
              <Link
                className="ft-orbit-action-primary"
                aria-label="Adaugă cheltuială"
                href="/transactions?create=expense#transaction-form"
              >
                <span>
                  <Plus aria-hidden="true" />
                </span>
                Cheltuială
              </Link>
              <Link
                aria-label="Adaugă venit"
                href="/transactions?create=income#transaction-form"
              >
                <span>
                  <ArrowDownLeft aria-hidden="true" />
                </span>
                Venit
              </Link>
              <Link href="/transfers">
                <span>
                  <ArrowLeftRight aria-hidden="true" />
                </span>
                Transferuri
              </Link>
            </>
          )}
          <Link href={basePath + "/analytics"}>
            <span>
              <ChartNoAxesCombined aria-hidden="true" />
            </span>
            Analize
          </Link>
        </nav>
      </OrbitBalance>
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
