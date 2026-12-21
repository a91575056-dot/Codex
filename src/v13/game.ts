import { book, net, financeCommand, tickAccounts, income } from "./finance";
import { customer, season, rival } from "./market";
export { season, demand } from "./market";
import {
  stacks,
  finishLots,
  reserveInputs,
  salePlan,
  retail,
  validStock,
} from "./production";
import { validPlan } from "./layout.ts";
import { claim } from "./journal";
// Pure simulation. Every item carries its original recipe to the end of the chain.
export const stages = [
  { cost: 0, sold: 0, stars: 0, width: 7 },
  { cost: 50, sold: 8, stars: 0, width: 9 },
  { cost: 560, sold: 70, stars: 1, width: 11 },
  { cost: 5400, sold: 590, stars: 8, width: 15 },
  { cost: 23800, sold: 2450, stars: 48, width: 19 },
];
const branch = () => ({
  level: 0,
  served: 0,
  incoming: 0,
  cooking: 0,
  stale: 0,
  stock: 0,
  ready: 0,
  sold: 0,
  barista: false,
  next: 0,
  special: false,
  expenses: 0,
});
const zeros = () => Array<number>(6).fill(0);
export const fresh = () => ({
  version: 13,
  today: book(),
  yesterday: book(),
  wageTicks: 0,
  rentTicks: 0,
  interestTicks: 0,
  servicePaid: 0,
  loan: 0,
  arrears: 0,
  profits: 0,
  losses: 0,
  goodDays: 0,
  wasted: 0,
  serviced: 0,
  wear: zeros(),
  rank: zeros(),
  prices: [1, 1, 1],
  minimum: 1,
  reserve: 0,
  plan: 0,
  autoOrder: false,
  dispatch: true,
  pending: stacks(),
  shelf: [Array<number>(12).fill(9002), [], [], []] as number[][],
  floor: 0,
  wall: 0,
  brand: 0,
  turns: zeros(),
  paint: 0,
  mill: 0,
  negotiated: 0,
  xp: 0,
  claimed: Array<number>(48).fill(0),
  period: [0, 0],
  start: [0, 0],
  shift: 1440,
  wholesale: 30,
  batch: 3,
  repeats: zeros(),
  pace: zeros(),
  priority: 0,
  reputation: 70,
  happy: 0,
  lost: 0,
  serial: 1,
  line: [customer(1, 0, 0)],
  grade: 0,
  reward: 0,
  vip: false,
  second: 0,
  galas: 0,
  medals: [0, 0, 0],
  tech: [0, 0, 0],
  outlets: [] as ReturnType<typeof branch>[],
  cash: 24,
  time: 0,
  stage: 0,
  sold: 0,
  stars: 0,
  raw: 12,
  bins: [[], [], []] as number[][],
  jobs: zeros(),
  skill: zeros(),
  equipment: zeros(),
  modules: 0,
  staff: 0,
  trained: 0,
  paused: 0,
  manager: false,
  positions: zeros(),
  slots: [0, 1, 2, 3, 4, 5],
  recipe: 0,
  route: 0,
  until: 0,
  contract: 0,
  deadline: 0,
  offer: 0,
  failed: 0,
  delivered: 0,
  partners: 0,
  shops: [branch(), branch()],
  stamp: 0,
  carry: 0,
});
export type Game = ReturnType<typeof fresh>;
export const client = (g: Game) => Math.floor(g.time / 120) % 3;
export const quote = (g: Game) => {
  const type = client(g),
    grade = Math.min(g.stage, type);
  const units =
    [9, 12, 16][type] + [0, 0, 3, 12, 16][g.stage] + (season(g) === 2 ? 3 : 0);
  const reward = 65 + units * 4 + (g.route === 2 ? 45 : 0);
  return { type, grade, units, reward };
};
export const techCost = (g: Game, i: number) => [240, 900, 3200][g.tech[i]];
export const available = (g: Game, i: number) =>
  i >= 0 && i < 6 && (i !== 5 || g.stage >= 3);
export const moduleCosts = [100, 135, 195, 140, 280, 760];
export const cap = (g: Game, i: number) =>
  i === 0
    ? 12 + (g.modules & 1 ? 12 : 0) + g.stage * 6 + g.equipment[i] * 8
    : 2 +
      (g.route === 0 && i !== 3 ? g.tech[0] : 0) +
      g.equipment[i] +
      (g.modules & (1 << i) ? 2 : 0) +
      (g.stage >= 2 ? 1 : 0) +
      (g.stage >= 3 ? 2 : 0) +
      (i === 1 && g.route === 0 && g.stage > 0 ? 1 : 0);
export const buffer = (g: Game) => 6 + g.stage * 4 + g.equipment[0] * 3;
export const upgradeCost = (g: Game, i: number) =>
  [48, 158, 550][g.equipment[i]];
export const salary = [75, 64, 88, 68, 120, 460];
export const assignable = (g: Game, i: number) =>
  available(g, i) && g.stage >= (i === 4 ? 2 : i === 5 ? 3 : 1);
export function transferCost(g: Game, from: number, to: number) {
  if (
    g.manager ||
    !assignable(g, from) ||
    !assignable(g, to) ||
    !(g.staff & (1 << from)) ||
    g.staff & (1 << to) ||
    g.jobs[from] > g.time ||
    g.jobs[to] > g.time ||
    g.repeats[to]
  )
    return null;
  return Math.max(0, salary[to] - salary[from]);
}
export const trained = (g: Game, i: number) => !!(g.trained & (1 << i));
export function canExpand(g: Game) {
  const s = stages[g.stage + 1];
  return (
    !!s &&
    !g.arrears &&
    g.profits - g.losses + net(g.today) >= [10, 100, 700, 3500][g.stage] &&
    g.reputation >= [25, 30, 35, 40][g.stage] &&
    (g.stage < 2 || g.equipment[2] > 0) &&
    g.cash >= s.cost &&
    g.sold >= s.sold &&
    g.stars >= s.stars &&
    (g.stage < 1 || (trained(g, 1) && trained(g, 2))) &&
    (g.stage < 2 || g.manager) &&
    (g.stage < 3 ||
      (g.delivered >= 450 &&
        g.galas >= 3 &&
        g.medals.every((n) => n >= 5) &&
        g.tech.some((n) => n === 3) &&
        g.shops.every((b) => b.sold >= 30)))
  );
}
export const premium = (g: Game) =>
  g.route === 1 ? 4 + Math.floor(g.tech[1] / 2) : 3;
export function flour(g: Game) {
  // The bid locks three slow deliveries. Fall back to retail for a partial refill.
  const stock = cap(g, 0) - g.raw;
  const bulk =
    g.mill === 1 &&
    !(season(g) === 1 && g.time % 180 >= 150) &&
    stock >= 8 &&
    g.cash >= 8;
  const express = g.mill === 2 && g.cash >= 3;
  const price = bulk ? 1 : express ? 3 : 2;
  return {
    price,
    n: Math.min(
      stock,
      bulk ? 8 : express ? 18 : 12,
      Math.floor(g.cash / price),
    ),
    seconds: bulk ? 11 : express ? 2 : 5,
    bulk,
  };
}
export function quantity(g: Game, i: number) {
  if (g.jobs[i] > g.time) return 0;
  if (i === 0) return flour(g).n;
  if (i === 1)
    return Math.min(
      cap(g, i),
      g.raw,
      buffer(g) - g.bins[0].length,
      g.recipe === 0 ? Infinity : Math.floor(g.cash / g.recipe),
    );
  if (i === 2 || i === 4)
    return Math.min(
      cap(g, i),
      g.bins[i === 2 ? 0 : 1].length,
      buffer(g) - g.bins[i === 2 ? 1 : 2].length,
    );
  if (i === 3) return salePlan(g, cap(g, 3)).length;
  return Math.min(g.bins[2].length, cap(g, 5), g.contract || g.wholesale);
}
export function operate(g: Game, i: number, auto = false) {
  if (
    !available(g, i) ||
    g.jobs[i] > g.time ||
    (i === 5 && !g.contract && g.stage < 3)
  )
    return false;
  const n = quantity(g, i);
  if (!n || n < 0) return false;
  // Rush is optional. Insufficient cash must never block a standard batch.
  const order = flour(g);
  const fast =
    g.pace[i] === 1 &&
    g.cash >= (i === 0 ? n * order.price : i === 1 ? n * g.recipe : 0) + 2;
  const opening = g.cash;
  if (auto && i === 0 && g.raw > cap(g, 0) * [0.2, 0.5, 0.8][g.minimum])
    return false;
  if (
    auto &&
    i < 2 &&
    g.raw > 0 &&
    g.cash - n * (i ? g.recipe : order.price) < [0, 40, 150][g.reserve] &&
    (i === 0 || g.recipe)
  )
    return false;
  if (fast) g.cash -= 2;
  let seconds = [5, 5, 7, 5, 4, 10][i];
  if (i === 0) {
    g.cash -= order.price * n;
    seconds = order.seconds;
    if (order.bulk) {
      g.negotiated--;
      if (!g.negotiated) g.mill = 0;
    }
    g.pending[0] = Array(n).fill(order.bulk ? 1 : order.price === 3 ? 3 : 2);
  } else if (i === 1) {
    reserveInputs(g, 1, n);
    g.cash -= n * g.recipe;
    seconds += g.recipe * 2;
  } else if (i === 2) {
    reserveInputs(g, 2, n);
    seconds += Math.floor(Math.max(...g.pending[2]) / 10);
  } else if (i === 4) {
    reserveInputs(g, 3, n);
  } else {
    const lot = i === 3 ? retail(g, cap(g, 3)) : [];
    if (i === 5) {
      while (lot.length < n) {
        const idx = Math.max(0, g.bins[2].indexOf(g.grade));
        g.shelf[3].splice(idx, 1);
        lot.push(g.bins[2].splice(idx, 1)[0]);
      }
      g.cash += lot.reduce(
        (s, q) => s + 7 + (g.route === 2 ? g.tech[2] : 0) + 2 * q,
        0,
      );
    }
    if (g.route === 0 && g.tech[0] === 3 && n >= 4) g.cash += 2 * n;
    g.sold += n;
    if (i === 5) {
      g.delivered += n;
      if (!g.contract) g.wholesale -= n;
    }
    if (g.contract && (g.stage < 3 || i === 5)) {
      g.contract = Math.max(
        0,
        g.contract - lot.filter((q) => q === g.grade).length,
      );
      if (!g.contract && g.second) {
        g.grade = (g.grade + 1) % 3;
        g.contract = g.second;
        g.second = 0;
      } else if (!g.contract) {
        if (g.vip) {
          g.galas++;
          g.stars++;
        }
        g.stars++;
        g.vip = false;
        g.cash += g.reward;
        g.medals[g.grade]++;
        g.reputation = Math.min(100, g.reputation + 5);
        g.deadline = 0;
      }
    }
  }
  if (!auto && g.staff & (1 << i)) g.trained |= 1 << i;
  if (auto) g.skill[i]++;
  if (fast) g.today.fees += 2;
  const delta = g.cash - opening + (fast ? 2 : 0);
  if (delta > 0) {
    g.cash -= delta;
    income(g, delta);
  } else g.today.materials -= delta;
  g.today.power +=
    [0, 1, 2, 0, 1, 1][i] + Number(i === 2 && g.equipment[i] >= 2);
  g.wear[i] = Math.min(100, g.wear[i] + (fast ? 3 : 1));
  g.jobs[i] =
    g.time +
    Math.max(
      2,
      seconds +
        (g.wear[i] >= 70 ? 2 : 0) -
        g.rank[i] -
        (fast ? 3 : 0) +
        (auto ? 2 : 0) -
        g.equipment[i] -
        Number(g.skill[i] >= 30) -
        Number(g.skill[i] >= 120),
    );
  return true;
}
// Accepted management decisions renew the production plan. Idling cannot extend it.
export function act(g: Game, id: string, i = 0) {
  if (!Number.isInteger(i) || i < 0) return false;
  if (financeCommand(g, id, i)) {
    g.shift = 1440;
    return true;
  }
  const before = g.cash;
  if (id === "claim") {
    const ok = claim(g, i);
    g.today.grants += g.cash - before;
    return ok;
  }
  if (id === "review" && !g.shift) {
    g.shift = 1440;
    return true;
  }
  const ok = command(g, id, i);
  if (ok && !["post", "supply", "craft", "sell"].includes(id))
    g.today[["contract", "gala", "mill"].includes(id) ? "fees" : "capital"] +=
      before - g.cash;
  if (ok && id !== "batch") g.shift = 1440;
  return ok;
}
function command(g: Game, id: string, i = 0) {
  if (!Number.isInteger(i) || i < 0) return false;
  if (
    (id === "floor" || id === "wall" || id === "brand") &&
    i < 3 &&
    g[id] !== i
  ) {
    g[id] = i;
    return true;
  }
  if (id === "rotate" && g.stage && available(g, i) && i !== 3) {
    const turns = g.turns.slice();
    turns[i] = (turns[i] + 1) % 4;
    if (!validPlan({ ...g, turns })) return false;
    g.turns = turns;
    return true;
  }
  if (id === "paint" && i < 4 && g.paint !== i) {
    g.paint = i;
    return true;
  }
  if (id === "mill" && g.stage && i <= 2 && g.mill !== i && !g.negotiated) {
    if (i === 1) {
      if (
        g.cash < 12 ||
        g.reputation < (g.route === 1 && g.tech[1] === 3 ? 25 : 50)
      )
        return false;
      g.cash -= 12;
      g.negotiated = 3;
    }
    g.mill = i;
    return true;
  }
  if (id === "batch") {
    g.batch = g.batch === 1 ? 3 : g.batch === 3 ? 5 : 1;
    return true;
  }
  if (id === "priority" && g.manager && i <= 2 && i !== g.priority) {
    g.priority = i;
    return true;
  }
  if (
    id === "tech" &&
    i <= 2 &&
    g.stage > g.tech[i] &&
    g.tech[i] < 3 &&
    g.cash >= techCost(g, i)
  ) {
    g.cash -= techCost(g, i);
    g.tech[i]++;
    return true;
  }
  if (id === "pace" && available(g, i)) {
    g.pace[i] ^= 1;
    return true;
  }
  if (id === "stop" && available(g, i) && g.repeats[i]) {
    g.repeats[i] = 0;
    return true;
  }
  if (i >= 2 && g.outlets[i - 2]) {
    const branch = g.outlets[i - 2];
    if (id === "open" && branch.level < 4 && g.cash >= rent(g, i)) {
      g.cash -= rent(g, i);
      branch.level++;
      return true;
    }
    if (id === "employ" && g.cash >= 300 && !branch.barista) {
      g.cash -= 300;
      branch.barista = true;
      return true;
    }
    if (id === "special") {
      branch.special = !branch.special;
      return true;
    }
    if (["supply", "craft", "sell"].includes(id)) return local(g, id, i);
  }
  if (id === "transfer" && i < 36) {
    const from = Math.floor(i / 6),
      to = i % 6,
      cost = transferCost(g, from, to);
    if (cost === null || g.cash < cost) return false;
    g.cash -= cost;
    g.staff = (g.staff & ~(1 << from)) | (1 << to);
    g.trained &= ~(1 << from);
    g.paused &= ~(1 << from);
    g.skill[to] = g.skill[from];
    g.rank[to] = g.rank[from];
    g.skill[from] = g.rank[from] = 0;
    return true;
  }
  if (i > 5) return false;
  const flag = 1 << i;
  if (id === "post") {
    if (g.repeats[i]) return false;
    if (!operate(g, i)) return false;
    g.repeats[i] = trained(g, i) ? 0 : g.batch - 1;
    return true;
  }
  if (id === "expand" && canExpand(g)) {
    g.cash -= stages[++g.stage].cost;
    if (!validPlan(g)) {
      const old = g.positions.slice(),
        rot = g.turns.slice();
      g.positions.fill(0);
      g.turns.fill(0);
      for (let j = 0; j < 6; j++) {
        g.positions[j] = old[j];
        g.turns[j] = rot[j];
        if (!validPlan(g)) {
          g.positions[j] = 0;
          g.turns[j] = 0;
        }
      }
    }
  } else if (
    id === "install" &&
    g.stage &&
    available(g, i) &&
    !(g.modules & flag) &&
    g.cash >= moduleCosts[i]
  ) {
    g.modules |= flag;
    g.cash -= moduleCosts[i];
  } else if (
    id === "upgrade" &&
    available(g, i) &&
    g.equipment[i] < 3 &&
    g.cash >= upgradeCost(g, i)
  ) {
    g.cash -= upgradeCost(g, i);
    g.equipment[i]++;
  } else if (
    id === "hire" &&
    assignable(g, i) &&
    !(g.staff & flag) &&
    g.cash >= salary[i]
  ) {
    g.repeats[i] = 0;
    g.staff |= flag;
    g.cash -= salary[i];
  } else if (id === "pause" && trained(g, i)) g.paused ^= flag;
  else if (
    id === "manager" &&
    g.stage >= 2 &&
    !g.manager &&
    g.cash >= 380 &&
    (g.trained & 31) === 31
  ) {
    g.manager = true;
    g.cash -= 380;
  } else if (id === "recipe" && i <= Math.min(g.stage, 2) && g.recipe !== i)
    g.recipe = i;
  else if (
    id === "route" &&
    g.stage &&
    i < 3 &&
    g.route !== i &&
    g.time >= g.until
  ) {
    g.route = i;
    g.until = g.time + 60;
  } else if (
    (id === "contract" || (id === "gala" && g.stage >= 2 && g.cash >= 60)) &&
    g.stage >= 1 &&
    g.offer <= g.time &&
    g.cash >= 20
  ) {
    g.cash -= 20;
    const deal = quote(g);
    g.wholesale = 30 + g.tech[2] * 8;
    g.vip = id === "gala";
    if (g.vip) {
      g.cash -= 40;
      g.second = 10 + g.stage * 3;
      deal.reward += 180;
    }
    g.contract = deal.units;
    g.grade = deal.grade;
    g.reward = deal.reward;
    g.deadline = g.time + 90;
    g.offer = g.time + 120;
  } else if (
    id === "rescue" &&
    g.cash < 2 &&
    g.raw === 0 &&
    !g.pending.some((a) => a.length) &&
    !g.bins.some((b) => b.length)
  ) {
    g.raw = 1;
    g.shelf[0].push((g.time + 900) * 10 + 2);
    g.prices[0] = 1;
    g.recipe = 0;
  } else if (
    id === "partner" &&
    g.stage === 4 &&
    g.partners < 30 &&
    g.cash >= partnerCost(g) &&
    g.stars >= 48 + g.partners * 3
  ) {
    g.cash -= partnerCost(g);
    g.partners++;
    g.outlets.push({ ...branch(), level: 1, stock: 6 });
  } else if (i <= 1) {
    const shop = g.shops[i];
    if (
      id === "open" &&
      g.stage >= 2 + i &&
      shop.level < 4 &&
      g.cash >= rent(g, i)
    ) {
      g.cash -= rent(g, i);
      shop.level++;
    } else if (!shop.level) return false;
    else if (id === "special") shop.special = !shop.special;
    else if (id === "employ" && !shop.barista && g.cash >= 300) {
      g.cash -= 300;
      shop.barista = true;
    } else return local(g, id, i);
  } else return false;
  return true;
}
export const partnerCost = (g: Game) => 9000 * (g.partners + 1);
export const shops = (g: Game) => g.shops.concat(g.outlets);
export const rent = (g: Game, i: number) =>
  (i ? 1000 : 400) * 2 ** shops(g)[i].level;
function local(g: Game, id: string, i: number) {
  const before = g.cash;
  const b = i < 2 ? g.shops[i] : g.outlets[i - 2];
  if (
    id === "sell" &&
    b.served >= 6 + 6 * b.level + (season(g) === (i ? 3 : 2) ? 6 : 0)
  )
    return false;
  const units = b.sold;
  if (!localRaw(g, id, i)) return false;
  b.served += b.sold - units;
  const delta = g.cash - before;
  if (delta > 0) {
    g.cash = before;
    income(g, delta);
  } else g.today.materials -= delta;
  return true;
}
function localRaw(g: Game, id: string, i: number) {
  const b = i < 2 ? g.shops[i] : g.outlets[i - 2],
    n = b.level;
  if (!n || g.time < b.next) return false;
  if (i >= 2) {
    const clients = 1 + ((i + season(g)) % 3);
    if (
      id === "supply" &&
      g.bins[2].length &&
      b.stock < 6 * n &&
      !(g.stage >= 3 && g.contract)
    ) {
      const count = Math.min(6 * n - b.stock, g.bins[2].length, 2 * n);
      g.bins[2].splice(0, count);
      g.shelf[3].splice(0, count);
      b.incoming = count;
    } else if (id === "craft" && b.stock && b.ready < 4 * n) {
      const k = Math.min(n, b.stock, 4 * n - b.ready);
      b.cooking = k;
      b.stock -= k;
    } else if (id === "sell" && b.ready) {
      const k = Math.min(b.ready, clients + Number(!b.special)),
        expense = n;
      g.cash += k * (b.special ? 20 : 16);
      g.today.power += expense;
      b.expenses += expense;
      b.ready -= k;
      b.sold += k;
    } else return false;
    b.next = g.time + 4 + (b.special ? 3 : 0);
    return true;
  }
  if (id === "supply" && b.stock < 8 * n && g.cash >= 24) {
    const count = Math.min(8, 8 * n - b.stock);
    b.incoming = count;
    g.cash -= count * 3;
  } else if (id === "craft" && b.stock && b.ready < 4 * n) {
    const k = Math.min(b.stock, n + (i ? 0 : 1), 4 * n - b.ready);
    b.stock -= k;
    b.cooking = k;
  } else if (id === "sell" && b.ready) {
    if (b.special && i === 0) {
      // Breakfast pairs each espresso with a packed item from the bakery.
      const k = Math.min(b.ready, g.bins[2].length, n);
      if (!k || (g.contract && g.stage >= 3)) return false;
      g.shelf[3].splice(0, k);
      const goods = g.bins[2].splice(0, k);
      b.ready -= k;
      b.sold += k;
      g.sold += k;
      g.cash += goods.reduce((sum, q) => sum + 24 + q * 3, 0);
    } else if (b.special) {
      // Event orders require a full bouquet set and a longer handover.
      if (b.ready < n * 2) return false;
      b.ready -= n * 2;
      b.sold += n * 2;
      g.cash += n * 2 * (season(g) === 3 ? 29 : 21);
    } else {
      const k = Math.min(b.ready, n + (season(g) === (i ? 3 : 2) ? 2 : 0));
      b.ready -= k;
      b.sold += k;
      g.cash += k * (i ? 15 : 10);
    }
  } else return false;
  b.next = g.time + (i ? 6 : 4) + (b.special && i && id === "sell" ? 12 : 0);
  return true;
}
export function advance(g: Game, seconds: number) {
  if (!Number.isSafeInteger(seconds) || seconds <= 0 || seconds > 14400) return;
  for (let j = 0; j < seconds; j++) {
    if (!g.shift) break;
    g.shift--;
    g.time++;
    finishLots(g);
    for (const b of [...g.shops, ...g.outlets]) {
      if (b.ready && b.stale <= g.time) {
        g.wasted += b.ready;
        g.today.waste += b.ready;
        b.ready = 0;
      }
      if (b.next <= g.time) {
        b.stock += b.incoming;
        if (!b.ready && b.cooking) b.stale = g.time + 120;
        b.ready += b.cooking;
        b.incoming = b.cooking = 0;
      }
    }
    if (g.deadline && g.deadline <= g.time) {
      g.failed++;
      g.reputation = Math.max(0, g.reputation - 8);
      g.vip = false;
      g.deadline = g.contract = g.second = 0;
    }
    g.line = g.line.filter((c) => {
      if (c.expires > g.time) return true;
      g.lost++;
      g.reputation = Math.max(0, g.reputation - 1);
      return false;
    });
    if (
      g.line.length < 4 &&
      g.time %
        ((g.stage === 0 ? 12 : g.reputation < 40 ? 10 : 7) +
          (rival(g) < 8 ? 2 : 0)) ===
        0
    )
      g.line.push(customer(++g.serial, g.time, g.stage));
    if (
      g.manager &&
      g.autoOrder &&
      !g.contract &&
      g.cash >= 50 + [0, 40, 150][g.reserve] &&
      command(g, "contract")
    )
      g.today.fees += 20;
    if (g.manager && !g.contract && g.plan)
      g.recipe = g.plan === 1 ? (g.line[0]?.want ?? 0) : 0;
    if (g.manager && g.priority === 1 && g.contract) g.recipe = g.grade;
    if (
      g.manager &&
      !g.plan &&
      g.priority === 2 &&
      !g.contract &&
      g.line.length
    )
      g.recipe = g.line[0].want;
    for (const i of g.priority === 2
      ? [3, 5, 4, 2, 1, 0]
      : [5, 3, 4, 2, 1, 0]) {
      if (!trained(g, i)) {
        if (g.repeats[i] && g.jobs[i] <= g.time) {
          if (operate(g, i)) g.repeats[i]--;
          else if (i === 0 || (i === 1 && g.raw === 0)) g.repeats[i] = 0;
        }
        continue;
      }
      if (g.paused & (1 << i)) continue;
      if (
        g.manager &&
        i === 1 &&
        !g.contract &&
        g.bins[2].length >= buffer(g) * 0.75
      )
        continue;
      if (
        i === 5 &&
        !g.contract &&
        g.route !== 2 &&
        g.bins[2].length < cap(g, 5)
      )
        continue;
      if (
        i === 3 &&
        ((g.stage >= 3 && g.contract && g.priority !== 2) ||
          (g.shops[0].special &&
            g.shops[0].ready &&
            g.bins[2].length <= g.shops[0].level))
      )
        continue;
      operate(g, i, true);
    }
    if (g.time % 3 === 0 && g.outlets.length) {
      const idx = Math.floor(g.time / 3) % g.outlets.length;
      const point = g.outlets[idx];
      if (point.barista && (g.dispatch || point.ready || point.stock))
        local(
          g,
          point.ready ? "sell" : point.stock ? "craft" : "supply",
          idx + 2,
        );
    }
    if (g.manager && g.cash < g.recipe + [0, 40, 150][g.reserve] && g.recipe)
      g.recipe = 0;
    g.shops.forEach((b, i) => {
      if (
        !b.barista ||
        g.time < b.next ||
        (!b.ready && !b.stock && g.cash < 24 + [0, 40, 150][g.reserve])
      )
        return;
      local(
        g,
        b.ready >= (i && b.special ? 2 * b.level : 1)
          ? "sell"
          : b.stock
            ? "craft"
            : "supply",
        i,
      );
    });
    tickAccounts(g);
    if (g.time % 180 === 0)
      for (const b of [...g.shops, ...g.outlets]) b.served = 0;
  }
}
export function resume(g: Game, now: number) {
  if (!Number.isSafeInteger(now) || now <= g.stamp) return 0;
  const elapsed = g.stamp ? Math.min(now - g.stamp, 1200000) : 0;
  g.stamp = now;
  if (!g.manager) return 0;
  const cash = g.cash,
    amount = elapsed + g.carry;
  advance(g, Math.floor(amount / 10000));
  g.carry = amount % 10000;
  return g.cash - cash;
}
export function load(raw: string | null): Game {
  try {
    const g = JSON.parse(raw || "") as Game;
    function valid(x: any, template: any): boolean {
      if (Array.isArray(template))
        return (
          Array.isArray(x) &&
          x.length === template.length &&
          x.every((v, i) => valid(v, template[i]))
        );
      if (typeof template === "object")
        return (
          x && Object.keys(template).every((k) => valid(x[k], template[k]))
        );
      return typeof template === "boolean"
        ? typeof x === "boolean"
        : Number.isSafeInteger(x) && x >= 0;
    }
    if (
      !Array.isArray(g.bins) ||
      g.bins.length !== 3 ||
      !valid(
        {
          ...g,
          shelf: fresh().shelf,
          pending: stacks(),
          bins: [[], [], []],
          line: fresh().line,
          outlets: [],
        },
        fresh(),
      ) ||
      !Array.isArray(g.line) ||
      g.line.length > 4 ||
      g.line.some(
        (c) =>
          !valid(c, fresh().line[0]) ||
          c.kind > 2 ||
          c.budget > 25 ||
          c.arrival > g.time ||
          c.want > Math.min(2, g.stage) ||
          c.expires > g.time + 65,
      ) ||
      !Array.isArray(g.outlets) ||
      g.outlets.length !== g.partners ||
      g.outlets.some(
        (b) =>
          !valid(b, branch()) ||
          !b.level ||
          b.level > 4 ||
          b.stock > 6 * b.level ||
          b.ready > 4 * b.level,
      ) ||
      ![1, 3, 5].includes(g.batch) ||
      g.repeats.some((n) => n > 4) ||
      g.priority > 2 ||
      g.pace.some((v) => v > 1) ||
      g.reputation > 100 ||
      g.tech.some((n) => n > 3) ||
      g.grade > 2 ||
      g.second > 22 ||
      g.reward > 500 ||
      g.shift > 1440 ||
      g.wholesale > 116 ||
      g.version !== 13 ||
      g.floor > 2 ||
      g.wall > 2 ||
      g.brand > 2 ||
      g.turns.some(
        (r, i) => r > 3 || (!!r && (i === 3 || !available(g, i) || !g.stage)),
      ) ||
      g.paint > 3 ||
      g.mill > 2 ||
      g.negotiated > 3 ||
      (g.mill === 1) !== !!g.negotiated ||
      g.claimed.some((v) => v > 1) ||
      g.start[0] > g.happy ||
      g.start[1] > g.medals.reduce((a, b) => a + b, 0) ||
      (g.outlets.length && g.stage !== 4) ||
      (g.second && !g.vip) ||
      (g.vip && !g.contract) ||
      Boolean(g.contract) !== Boolean(g.deadline) ||
      (g.deadline && g.deadline <= g.time) ||
      g.line.some((c) => c.expires <= g.time) ||
      g.stage > 4 ||
      g.recipe > Math.min(g.stage, 2) ||
      g.route > 2 ||
      g.partners > 30 ||
      g.carry >= 10000 ||
      g.modules > 63 ||
      g.staff > 63 ||
      (g.staff & g.trained) !== g.trained ||
      (g.trained & g.paused) !== g.paused ||
      (g.manager && (g.trained & 31) !== 31)
    )
      return fresh();
    if (
      !validStock(g, buffer(g), cap(g, 0)) ||
      g.loan > 180 ||
      g.today.paidBills < g.servicePaid ||
      g.interestTicks > 180 * 180 + 4500 ||
      g.rentTicks > 180 * 3000 ||
      g.wageTicks > 180 * 2000 ||
      g.servicePaid !== g.today.repairs ||
      g.wear.some((n) => n > 100) ||
      [...g.rank, ...g.prices, g.minimum, g.reserve, g.plan].some(
        (n) => n > 2,
      ) ||
      [...g.shops, ...g.outlets].some(
        (b, i) =>
          b.stock + b.incoming > b.level * (i < 2 ? 8 : 6) ||
          b.ready + b.cooking > b.level * 4 ||
          b.next > g.time + 18 ||
          ((b.incoming || b.cooking) && b.next <= g.time),
      ) ||
      g.raw > cap(g, 0) ||
      g.bins.some(
        (b) =>
          !Array.isArray(b) ||
          b.length > buffer(g) ||
          b.some((q) => ![0, 1, 2].includes(q)),
      ) ||
      g.jobs.some((t) => t > g.time + 20) ||
      g.equipment.some((n) => n > 3) ||
      g.shops.some(
        (b, i) =>
          b.level > 4 ||
          b.ready > b.level * 4 ||
          b.stock > b.level * 8 ||
          (b.level && g.stage < 2 + i),
      ) ||
      g.slots[3] !== 3 ||
      new Set(g.slots).size !== 6 ||
      g.slots.some(
        (n, i) => available(g, i) && n >= [5, 6, 7, 9, 9][g.stage],
      ) ||
      (g.staff & 32 && g.stage < 3) ||
      g.contract > 40 ||
      g.deadline > g.time + 90 ||
      g.offer > g.time + 120 ||
      g.galas > Math.floor(g.time / 120) + 1 ||
      g.stars > g.galas + Math.floor(g.time / 120) + 1 ||
      (g.stage === 4 && g.stars < 48) ||
      (g.modules && !g.stage)
    )
      return fresh();
    if (!validPlan(g)) return fresh();
    return g;
  } catch {
    return fresh();
  }
}

// The tester file is deliberately separate from the automatic local save.
export function readBackup(text: string, now: number) {
  if (text.length > 65536) throw Error("size");
  const input = JSON.parse(text);
  if (input?.format !== "MIEZ-13" || typeof input.state !== "object")
    throw Error("format");
  const state = load(JSON.stringify(input.state));
  if (
    !state.stamp ||
    state.stamp > now + 60000 ||
    state.cash > 1e10 ||
    state.time > 1e9 ||
    Object.keys(state).some((k) => !Object.hasOwn(fresh(), k)) ||
    JSON.stringify(state) !== JSON.stringify(input.state)
  )
    throw Error("state");
  return state;
}
export function backup(g: Game) {
  return JSON.stringify({ format: "MIEZ-13", state: g });
}
