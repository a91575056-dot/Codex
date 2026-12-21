import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Landmark,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { OrbitBalance } from "./orbit-balance";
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
        </nav>
      </OrbitBalance>
      <div className="fin-month ft-studio-month daily-month">
        <div className="ft-studio-month-top">
          <h2>Luna aceasta</h2>
        </div>
        <div className="ft-studio-month-inner">
          <div className="ft-studio-net">
            <p>Diferență</p>
            <strong className={surplus < 0 ? "negative" : ""}>
              {money(surplus)}
            </strong>
          </div>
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
