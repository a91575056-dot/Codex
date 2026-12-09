import { walletBalances } from "@/lib/wallets";
import { loanActivity, loanTotals, type Loan } from "@/lib/loans";
import { financialReport } from "@/lib/reports";
import { currentMonth } from "@/lib/finance-calculations";
import { getEnvelopes } from "./envelope-repository";
import { envelopeBalances } from "@/lib/envelopes";
import { transactionsInCurrency } from "@/lib/currency";
import type { Transfer } from "@/lib/operations";
import { getRecurringRules } from "./operations-repository";
import "server-only";
import { requireUser } from "@/lib/auth/session";
import { calculateFinance } from "@/lib/finance-calculations";
import { getPlanning, allRows } from "./planning-repository";
import { portfolioSummary, budgetProgress } from "@/lib/planning";
import { todayISO } from "@/lib/goals";
import type { AccountRow, CategoryRow, TransactionRow } from "./database.types";
async function getTransactions(
  client: Awaited<ReturnType<typeof requireUser>>["client"],
  userId: string,
) {
  const transactions: TransactionRow[] = [];
  // Supabase's default row limit must never silently truncate financial totals.
  for (let start = 0; ; start += 500) {
    const { data, error } = await client
      .from("transactions")
      .select("*")
      .eq("user_id", userId)
      .order("occurred_on", { ascending: false })
      .order("id")
      .range(start, start + 499);
    if (error) throw new Error("Tranzacțiile nu au putut fi încărcate.");
    transactions.push(...data);
    if (data.length < 500) break;
  }
  return transactions;
}

export async function getLedger(next = "/") {
  const { client, user } = await requireUser(next);
  const [a, c, transfers, loans, transactions] = await Promise.all([
    allRows<AccountRow>((f, t) =>
      client
        .from("accounts")
        .select("*")
        .eq("user_id", user.id)
        .order("name")
        .order("id")
        .range(f, t),
    ),
    allRows<CategoryRow>((f, t) =>
      client
        .from("categories")
        .select("*")
        .eq("user_id", user.id)
        .order("name")
        .order("id")
        .range(f, t),
    ),
    allRows<Transfer>((f, t) =>
      client
        .from("transfers")
        .select("*")
        .eq("user_id", user.id)
        .order("occurred_on", { ascending: false })
        .order("id")
        .range(f, t),
    ),
    allRows<Loan>((f, t) =>
      client
        .from("loans")
        .select("*")
        .eq("user_id", user.id)
        .order("occurred_on", { ascending: false })
        .order("id")
        .range(f, t),
    ),
    getTransactions(client, user.id),
  ]);
  return { accounts: a, categories: c, transactions, transfers, loans, user };
}
export async function getUserFinance() {
  const [ledger, planning, recurring, envelopes] = await Promise.all([
    getLedger(),
    getPlanning(),
    getRecurringRules(),
    getEnvelopes(),
  ]);
  const data = calculateFinance(
    ledger.accounts,
    ledger.categories,
    ledger.transactions,
    new Date(),
    "MDL",
    ledger.loans,
  );
  const euro = calculateFinance(
    ledger.accounts,
    ledger.categories,
    ledger.transactions,
    new Date(),
    "EUR",
    ledger.loans,
  );
  const portfolio = portfolioSummary(planning.holdings);
  const mdlTransactions = transactionsInCurrency(
    ledger.accounts,
    ledger.transactions,
  );
  const names = new Map(ledger.categories.map((c) => [c.id, c.name]));
  return {
    ...data,
    wallets: walletBalances(
      ledger.accounts,
      ledger.transactions,
      ledger.transfers,
      ledger.loans,
    ),
    envelopeAccounts: ledger.accounts.map((a) => ({
      id: a.id,
      name: a.name,
      currency: a.currency,
    })),
    envelopes: envelopeBalances(
      envelopes,
      ledger.accounts,
      ledger.categories,
      ledger.transactions,
    ),
    loanSummary: {
      MDL: loanTotals(ledger.loans, "MDL"),
      EUR: loanTotals(ledger.loans, "EUR"),
    },
    transactions: [
      ...data.transactions,
      ...euro.transactions,
      ...loanActivity(ledger.loans, ledger.accounts),
    ].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id)),
    euro: ledger.accounts.some((a) => a.currency === "EUR")
      ? { balance: euro.balance, income: euro.income, expenses: euro.expenses }
      : undefined,
    upcoming: recurring
      .filter((r) => r.active)
      .slice(0, 5)
      .map((r) => ({
        id: r.id,
        currency: ledger.accounts.find((a) => a.id === r.account_id)?.currency,
        name: r.description,
        date: r.next_due_on,
        amount: ((r.kind === "income" ? 1 : -1) * r.amount_minor) / 100,
      })),
    expenseDistribution: financialReport(
      mdlTransactions,
      ledger.categories,
      currentMonth() + "-01",
      todayISO(),
    )
      .categories.filter((c) => c.kind === "expense" && c.total > 0)
      .map((c) => ({ name: c.name, amount: c.total / 100 })),
    portfolioDetails: {
      cost: portfolio.cost / 100,
      profit: portfolio.profit / 100,
      percent: portfolio.percent,
      positions: portfolio.positions.map((h) => ({
        id: h.id,
        name: h.name,
        symbol: h.symbol,
        assetClass: h.asset_class,
        value: h.value / 100,
        profit: h.profit / 100,
        priceOn: h.price_on,
      })),
    },
    portfolio: portfolio.value / 100,
    allocation: portfolio.allocation,
    budgets: planning.budgets
      .filter((b) => b.month_start.startsWith(todayISO().slice(0, 7)))
      .map((b) => ({
        name: names.get(b.category_id) || "Categorie",
        spent: budgetProgress(b, mdlTransactions).spent / 100,
        limit: b.limit_minor / 100,
      })),
  };
}

export const supabaseRepository: import("@/types/finance").FinanceRepository = {
  getSnapshot: getUserFinance,
};
