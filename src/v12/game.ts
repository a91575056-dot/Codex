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
  version: 12,
  floor: 0,
  wall: 0,
  brand: 0,
  turns: zeros(),
  paint: 0,
  mill: 0,
  negotiated: 0,
  xp: 0,
  claimed: Array<number>(45).fill(0),
  period: [0, 0],
  start: [0, 0],
  shift: 1440,
  wholesale: 80,
  batch: 3,
  repeats: zeros(),
  pace: zeros(),
  priority: 0,
  reputation: 70,
  happy: 0,
  lost: 0,
  serial: 1,
  line: [{ want: 0, expires: 65, vip: false }],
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
export const season = (g: Game) => Math.floor(g.time / 180) % 4;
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
export const demand = (g: Game) =>
  [4, 2, 6, 3][season(g)] + Number(g.reputation >= 85);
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
export const trained = (g: Game, i: number) => !!(g.trained & (1 << i));
export function canExpand(g: Game) {
  const s = stages[g.stage + 1];
  return (
    !!s &&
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
  const bulk = g.mill === 1 && stock >= 8 && g.cash >= 8;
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
  if (i === 3)
    return Math.min(
      g.line.length ? Infinity : 0,
      cap(g, 3),
      demand(g) + (g.route === 1 ? 1 : 0),
      g.bins[2].length,
    );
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
  if (i === 0 && auto && g.raw > cap(g, 0) / 2) return false;
  if (fast) g.cash -= 2;
  let seconds = [5, 5, 7, 5, 4, 10][i];
  if (i === 0) {
    g.cash -= order.price * n;
    seconds = order.seconds;
    if (order.bulk) {
      g.negotiated--;
      if (!g.negotiated) g.mill = 0;
    }
    g.raw += n;
  } else if (i === 1) {
    g.raw -= n;
    g.cash -= n * g.recipe;
    g.bins[0].push(...Array(n).fill(g.recipe));
    seconds += g.recipe * 2;
  } else if (i === 2) {
    const lot = g.bins[0].splice(0, n);
    g.bins[1].push(...lot);
    seconds += Math.max(...lot);
  } else if (i === 4) {
    g.bins[2].push(...g.bins[1].splice(0, n));
  } else {
    const lot: number[] = [];
    const customer = g.line[0];
    const wanted =
      g.contract && (i === 5 || g.stage < 3) ? g.grade : customer?.want;
    while (lot.length < n) {
      const index = g.bins[2].indexOf(wanted);
      lot.push(g.bins[2].splice(Math.max(0, index), 1)[0]);
    }
    if (i === 3) {
      g.line.shift();
      const satisfied = lot.includes(customer.want);
      g.reputation = Math.max(
        0,
        Math.min(100, g.reputation + (satisfied ? 3 : -1)),
      );
      if (satisfied) {
        g.happy++;
        g.cash += customer.vip
          ? 24 + (g.route === 1 && g.tech[1] >= 1 ? 4 : 0)
          : 3;
      }
    }
    // A complete bakery crate earns the cooperative rate.
    if (g.route === 0 && g.tech[0] === 3 && n >= 4) g.cash += 3 * n;
    g.sold += n;
    const unit =
      i === 5 ? 8 + (g.route === 2 ? g.tech[2] : 0) : [8, 7, 10, 9][season(g)];
    g.cash += lot.reduce(
      (s, q) => s + unit + q * (i === 5 ? 3 : premium(g)),
      0,
    );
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
  if (auto) {
    g.skill[i]++;
    // Wages cannot push an empty till into debt.
    if (i === 3 || i === 5) g.cash -= 1;
  }
  g.jobs[i] =
    g.time +
    Math.max(
      2,
      seconds -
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
  if (id === "claim") return Number.isInteger(i) && claim(g, i);
  if (id === "review" && !g.shift) {
    g.shift = 1440;
    return true;
  }
  const ok = command(g, id, i);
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
    g.wholesale = 80 + g.tech[2] * 12;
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
    !g.bins.some((b) => b.length)
  ) {
    g.raw = 1;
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
      b.stock += count;
    } else if (id === "craft" && b.stock && b.ready < 4 * n) {
      const k = Math.min(n, b.stock, 4 * n - b.ready);
      b.ready += k;
      b.stock -= k;
    } else if (id === "sell" && b.ready) {
      const k = Math.min(b.ready, clients + Number(!b.special)),
        expense = n + Number(b.barista) * 2;
      g.cash += k * (b.special ? 20 : 16) - expense;
      b.expenses += expense;
      b.ready -= k;
      b.sold += k;
    } else return false;
    b.next = g.time + 4 + (b.special ? 3 : 0);
    return true;
  }
  if (id === "supply" && b.stock < 8 * n && g.cash >= 24) {
    const count = Math.min(8, 8 * n - b.stock);
    b.stock += count;
    g.cash -= count * 3;
  } else if (id === "craft" && b.stock && b.ready < 4 * n) {
    const k = Math.min(b.stock, n + (i ? 0 : 1), 4 * n - b.ready);
    b.stock -= k;
    b.ready += k;
  } else if (id === "sell" && b.ready) {
    if (b.special && i === 0) {
      // Breakfast pairs each espresso with a packed item from the bakery.
      const k = Math.min(b.ready, g.bins[2].length, n);
      if (!k || (g.contract && g.stage >= 3)) return false;
      const goods = g.bins[2].splice(0, k);
      b.ready -= k;
      b.sold += k;
      g.sold += k;
      g.cash +=
        goods.reduce((sum, q) => sum + 24 + q * 3, 0) - Number(b.barista);
    } else if (b.special) {
      // Event orders require a full bouquet set and a longer handover.
      if (b.ready < n * 2) return false;
      b.ready -= n * 2;
      b.sold += n * 2;
      g.cash += n * 2 * (season(g) === 3 ? 29 : 21) - Number(b.barista);
    } else {
      const k = Math.min(b.ready, n + (season(g) === (i ? 3 : 2) ? 2 : 0));
      b.ready -= k;
      b.sold += k;
      g.cash += k * (i ? 15 : 10) - Number(b.barista);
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
    if (g.deadline && g.deadline <= g.time) {
      g.failed++;
      g.reputation = Math.max(0, g.reputation - 8);
      g.vip = false;
      g.deadline = g.contract = g.second = 0;
    }
    while (g.line.length && g.line[0].expires <= g.time) {
      g.line.shift();
      g.lost++;
      g.reputation = Math.max(0, g.reputation - 2);
    }
    if (
      g.line.length < 4 &&
      g.time % (g.stage === 0 ? 12 : g.reputation < 40 ? 9 : 6) === 0
    ) {
      g.serial++;
      g.line.push({
        want: g.serial % (1 + Math.min(2, g.stage)),
        vip: g.serial % 5 === 0,
        expires: g.time + 65,
      });
    }
    if (g.manager && g.priority === 1 && g.contract && (!g.vip || g.second))
      g.recipe = g.grade;
    if (g.manager && g.priority === 2 && !g.contract && g.line.length)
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
      if (point.barista)
        local(
          g,
          point.ready ? "sell" : point.stock ? "craft" : "supply",
          idx + 2,
        );
    }
    if (g.manager && g.cash < g.recipe && g.recipe) g.recipe = 0;
    g.shops.forEach((b, i) => {
      if (!b.barista || g.time < b.next) return;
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
  }
}
export function resume(g: Game, now: number) {
  if (!Number.isSafeInteger(now) || now <= g.stamp) return 0;
  const elapsed = g.stamp ? Math.min(now - g.stamp, 7200000) : 0;
  g.stamp = now;
  if (!g.manager) return 0;
  const cash = g.cash,
    amount = elapsed + g.carry;
  advance(g, Math.floor(amount / 5000));
  g.carry = amount % 5000;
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
        { ...g, bins: [[], [], []], line: fresh().line, outlets: [] },
        fresh(),
      ) ||
      !Array.isArray(g.line) ||
      g.line.length > 4 ||
      g.line.some(
        (c) =>
          !valid(c, fresh().line[0]) || c.want > 2 || c.expires > g.time + 65,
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
      g.version !== 12 ||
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
      g.carry >= 5000 ||
      g.modules > 63 ||
      g.staff > 63 ||
      (g.staff & g.trained) !== g.trained ||
      (g.trained & g.paused) !== g.paused ||
      (g.manager && (g.trained & 31) !== 31)
    )
      return fresh();
    if (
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
  if (input?.format !== "MIEZ-12" || typeof input.state !== "object")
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
  return JSON.stringify({ format: "MIEZ-12", state: g });
}
