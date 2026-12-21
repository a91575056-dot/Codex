import { money } from "@/lib/finance";
import { safeTotal } from "@/lib/planning";
import Link from "next/link";
import {
  Wallet,
  HandCoins,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  Target,
  ArrowRight,
  ChevronRight,
} from "lucide-react";
import { Heading, StatCard, Transactions } from "./finance-view";
import { DashboardOverview } from "./dashboard-overview";
import type { FinanceData } from "@/types/finance";
export function ConnectedStats({ data }: { data: FinanceData }) {
  return (
    <div className="stats-grid dashboard-metrics">
      <StatCard
        label="Sold total"
        value={data.balance}
        change="MDL"
        note="conturi MDL · până astăzi"
        icon={Wallet}
        featured
        detail={
          data.wallets && (
            <WalletBreakdown balance={data.wallets.MDL} currency="MDL" />
          )
        }
        action={{ href: "/settings", label: "Gestionează conturile" }}
      />
      <StatCard
        label="Venituri lunare"
        value={data.income}
        change="MDL"
        note="luna curentă · până astăzi"
        icon={ArrowDownLeft}
        action={{
          href: "/transactions?create=income#transaction-form",
          label: "Înregistrează un venit",
        }}
      />
      <StatCard
        label="Cheltuieli lunare"
        value={data.expenses}
        change="MDL"
        note="luna curentă · până astăzi"
        icon={ArrowUpRight}
        action={{ href: "/quick-expense", label: "Cheltuială rapidă" }}
      />
      <StatCard
        label="Surplus lunar"
        value={data.income - data.expenses}
        change="MDL"
        note="venituri minus cheltuieli · nu economii transferate"
        icon={Target}
      />
      <StatCard
        label="Valoare portofoliu"
        value={data.portfolio}
        change="MDL"
        note="evaluări introduse manual"
        icon={TrendingUp}
        action={{ href: "/investments", label: "Adaugă o investiție" }}
      />
      <StatCard
        label="Rezultat nerealizat"
        value={data.portfolioDetails?.profit || 0}
        change="MDL"
        note="valoare minus cost · evaluări manuale"
        icon={TrendingUp}
      />
    </div>
  );
}
export function ConnectedDashboard({ data }: { data: FinanceData }) {
  const categoryBalances = data.envelopes ?? [];
  const totals = (["MDL", "EUR"] as const).flatMap((currency) => {
    const rows = categoryBalances.filter((b) => b.currency === currency);
    return rows.length
      ? [money(safeTotal(rows.map((b) => b.available)) / 100, currency)]
      : [];
  });
  return (
    <>
      <Heading title="Finanțele tale" description="" />
      <DashboardOverview data={data} />
      <Link
        className="daily-budget-link daily-loans-link"
        href="/debts"
        aria-label="Împrumuturi"
      >
        <span className="daily-budget-icon">
          <HandCoins size={18} aria-hidden="true" />
        </span>
        <span>
          <strong>Împrumuturi</strong>
          <small>De primit și de restituit</small>
        </span>
        <ChevronRight size={16} aria-hidden="true" />
      </Link>
      {totals.length > 0 && (
        <Link className="daily-budget-link" href="/budgets#automatic-budgets">
          <span className="daily-budget-icon">
            <Wallet size={18} aria-hidden="true" />
          </span>
          <span>
            <strong>Bugete</strong>
            <small>Disponibil pe categorii</small>
          </span>
          <span className="daily-budget-total">{totals.join(" · ")}</span>
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      )}
      {!data.transactions.length && (
        <section
          className="dashboard-onboarding"
          aria-labelledby="first-transaction-title"
        >
          <h2 id="first-transaction-title">
            Începe cu primul venit sau prima cheltuială
          </h2>
          <p>
            Soldul inițial arată ce aveai deja în cont. Acesta nu se numără ca
            venit lunar.
          </p>
          <Link
            className="text-link"
            href="/transactions?create=income#transaction-form"
          >
            Înregistrează primul venit <ArrowRight size={16} />
          </Link>
        </section>
      )}
      <div className="ft-orbit-activity daily-transactions">
        <Transactions
          data={{ ...data, transactions: data.transactions.slice(0, 5) }}
          demo={false}
        />
      </div>
    </>
  );
}
function WalletBreakdown({
  balance,
  currency,
}: {
  balance: import("@/lib/wallets").WalletBalance;
  currency: "MDL" | "EUR";
}) {
  return (
    <dl
      className="wallet-breakdown"
      aria-label={`Solduri separate ${currency}`}
    >
      <div>
        <dt>Cash</dt>
        <dd>{money(balance.cash, currency)}</dd>
      </div>
      <div>
        <dt>Card</dt>
        <dd>{money(balance.card, currency)}</dd>
      </div>
      {balance.other !== 0 && (
        <div>
          <dt>Alte conturi</dt>
          <dd>{money(balance.other, currency)}</dd>
        </div>
      )}
    </dl>
  );
}
