import type { Game } from "./game";
export const DAY = 180;
export const book = (opening = 24) => ({
  opening,
  revenue: 0,
  materials: 0,
  payroll: 0,
  rent: 0,
  power: 0,
  repairs: 0,
  interest: 0,
  fees: 0,
  capital: 0,
  borrowed: 0,
  repaid: 0,
  grants: 0,
  paidBills: 0,
  waste: 0,
  closing: opening,
});
export type Book = ReturnType<typeof book>;
export const net = (b: Book) =>
  b.revenue -
  b.materials -
  b.payroll -
  b.rent -
  b.power -
  b.repairs -
  b.interest -
  b.fees;
export const margin = (b: Book) =>
  b.revenue ? Math.round((100 * net(b)) / b.revenue) : 0;
export const movement = (b: Book) =>
  b.revenue +
  b.grants +
  b.borrowed -
  b.repaid -
  b.capital -
  b.materials -
  b.fees -
  b.paidBills;
export const dayOf = (g: Game) => Math.floor(g.time / DAY) + 1;
export const wage = (g: Game, i: number) =>
  [12, 17, 21, 14, 15, 26][i] + g.rank[i] * 8;
export function costs(g: Game) {
  let pay = g.manager ? 32 : 0;
  for (let i = 0; i < 6; i++) if (g.staff & (1 << i)) pay += wage(g, i);
  let space = [3, 22, 50, 130, 235][g.stage];
  for (const b of [...g.shops, ...g.outlets])
    if (b.level) {
      space += 18 * b.level;
      if (b.barista) pay += 28;
    }
  return { pay, space };
}
export function bill(g: Game, amount: number) {
  const paid = Math.min(g.cash, amount);
  g.cash -= paid;
  g.today.paidBills += paid;
  g.arrears += amount - paid;
}
export function income(g: Game, amount: number) {
  g.cash += amount;
  g.today.revenue += amount;
  const collect = Math.min(g.arrears, Math.floor(amount / 3));
  g.arrears -= collect;
  g.today.paidBills += collect;
  g.cash -= collect;
}
export function tickAccounts(g: Game) {
  const b = g.today;
  const { pay, space } = costs(g);
  g.wageTicks += pay;
  g.rentTicks += space;
  g.interestTicks += g.loan;
  if (g.time % DAY) return;
  b.payroll = Math.floor(g.wageTicks / DAY);
  g.wageTicks %= DAY;
  b.rent = Math.floor(g.rentTicks / DAY);
  g.rentTicks %= DAY;
  b.interest = Math.floor(g.interestTicks / (DAY * 25));
  g.interestTicks %= DAY * 25;
  bill(
    g,
    b.rent + b.interest + b.payroll + b.power + b.repairs - g.servicePaid,
  );
  g.servicePaid = 0;
  const payment = Math.min(g.loan, 30, Math.max(0, g.cash - 20));
  g.loan -= payment;
  b.repaid += payment;
  g.cash -= payment;
  b.closing = g.cash;
  if (net(b) > 0 && !g.arrears) g.goodDays++;
  g.profits += Math.max(0, net(b));
  g.losses += Math.max(0, -net(b));
  g.yesterday = b;
  g.today = book(g.cash);
}
export function financeCommand(g: Game, id: string, i: number) {
  if (id === "credit" && !g.loan && !g.arrears) {
    g.loan = 180;
    g.cash += 180;
    g.today.borrowed += 180;
    return true;
  }
  if (id === "pay" && g.cash && (g.loan || g.arrears)) {
    const dues = Math.min(g.arrears, g.cash);
    g.arrears -= dues;
    g.cash -= dues;
    g.today.paidBills += dues;
    const n = Math.min(g.cash, g.loan);
    g.loan -= n;
    g.cash -= n;
    g.today.repaid += n;
    return true;
  }
  if (id === "price" && i < 9 && Math.floor(i / 3) <= g.stage) {
    const q = Math.floor(i / 3);
    if (g.prices[q] === i % 3) return false;
    g.prices[q] = i % 3;
    return true;
  }
  if (
    id === "promote" &&
    i < 6 &&
    g.trained & (1 << i) &&
    g.rank[i] < 2 &&
    g.skill[i] >= 20 * (g.rank[i] + 1) &&
    g.cash >= 90
  ) {
    g.cash -= 90;
    g.today.capital += 90;
    g.rank[i]++;
    return true;
  }
  if (id === "service" && i < 6 && g.wear[i] >= 20 && g.cash >= 14) {
    g.wear[i] = 0;
    g.cash -= 14;
    g.today.paidBills += 14;
    g.today.repairs += 14;
    g.servicePaid += 14;
    g.serviced++;
    return true;
  }
  if (id === "restock" && i <= 2 && g.minimum !== i) {
    g.minimum = i;
    return true;
  }
  if (id === "reserve" && g.manager && i <= 2 && i !== g.reserve) {
    g.reserve = i;
    return true;
  }
  if (id === "plan" && g.manager && i <= 2 && g.plan !== i) {
    g.plan = i;
    return true;
  }
  if (id === "autoOrder" && g.manager) {
    g.autoOrder = !g.autoOrder;
    return true;
  }
  if (id === "dispatch" && g.manager) {
    g.dispatch = !g.dispatch;
    return true;
  }
  return false;
}
