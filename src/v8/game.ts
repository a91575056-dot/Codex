// Pure simulation. Every item carries its original recipe to the end of the chain.
export const stages = [
  { cost: 0, sold: 0, stars: 0, width: 7 },
  { cost: 50, sold: 8, stars: 0, width: 9 },
  { cost: 560, sold: 70, stars: 1, width: 11 },
  { cost: 5400, sold: 590, stars: 8, width: 15 },
  { cost: 23800, sold: 2450, stars: 32, width: 19 },
];
const branch = () => ({
  level: 0,
  stock: 0,
  ready: 0,
  sold: 0,
  barista: false,
  next: 0,
  special: false,
});
const zeros = () => Array<number>(6).fill(0);
export const fresh = () => ({
  version: 8,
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
export const demand = (g: Game) => [4, 2, 6, 3][season(g)];
export const available = (g: Game, i: number) =>
  i >= 0 && i < 6 && (i !== 5 || g.stage >= 3);
export const moduleCosts = [100, 135, 195, 140, 280, 760];
export const cap = (g: Game, i: number) =>
  i === 0
    ? 12 + (g.modules & 1 ? 12 : 0) + g.stage * 6 + g.equipment[i] * 8
    : 2 +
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
    (g.stage < 3 || g.delivered >= 40)
  );
}
export function quantity(g: Game, i: number) {
  if (i === 0) return Math.min(12, cap(g, 0) - g.raw, Math.floor(g.cash / 2));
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
      cap(g, 3),
      demand(g) + (g.route === 1 ? 1 : 0),
      g.bins[2].length,
    );
  return Math.min(g.bins[2].length, cap(g, 5), g.contract || Infinity);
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
  let seconds = [5, 5, 7, 5, 4, 10][i];
  if (i === 0) {
    if (auto && g.raw > cap(g, 0) / 2) return false;
    g.cash -= 2 * n;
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
    const lot = g.bins[2].splice(0, n);
    g.sold += n;
    const unit =
      i === 5
        ? 8 + Math.floor(Math.sqrt(g.partners * 4))
        : [8, 7, 10, 9][season(g)];
    g.cash += lot.reduce((s, q) => s + unit + q * (g.route === 1 ? 5 : 3), 0);
    if (i === 5) g.delivered += n;
    if (g.contract && (g.stage < 3 || i === 5)) {
      g.contract = Math.max(0, g.contract - n);
      if (!g.contract) {
        g.stars++;
        g.cash += g.route === 2 ? 125 : 80;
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
      seconds +
        (auto ? 2 : 0) -
        g.equipment[i] -
        Number(g.skill[i] >= 30) -
        Number(g.skill[i] >= 120),
    );
  return true;
}
export function act(g: Game, id: string, i = 0) {
  if (!Number.isInteger(i) || i < 0 || i > 5) return false;
  const flag = 1 << i;
  if (id === "post") return operate(g, i);
  if (id === "expand" && canExpand(g)) {
    g.cash -= stages[++g.stage].cost;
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
    id === "contract" &&
    g.stage >= 1 &&
    g.offer <= g.time &&
    g.cash >= 20
  ) {
    g.cash -= 20;
    g.contract = [8, 12, 16][client(g)] + g.stage * 2;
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
    g.stars >= 32 + g.partners * 3
  ) {
    g.cash -= partnerCost(g);
    g.partners++;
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
export const rent = (g: Game, i: number) =>
  (i ? 1000 : 400) * 2 ** g.shops[i].level;
function local(g: Game, id: string, i: number) {
  const b = g.shops[i],
    n = b.level;
  if (!n || g.time < b.next) return false;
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
    g.time++;
    if (g.deadline && g.deadline <= g.time) {
      g.failed++;
      g.deadline = g.contract = 0;
    }
    for (const i of [5, 3, 4, 2, 1, 0]) {
      if (!trained(g, i) || g.paused & (1 << i)) continue;
      if (
        i === 5 &&
        !g.contract &&
        g.route !== 2 &&
        g.bins[2].length < cap(g, 5)
      )
        continue;
      if (
        i === 3 &&
        ((g.stage >= 3 && g.contract) ||
          (g.shops[0].special &&
            g.shops[0].ready &&
            g.bins[2].length <= g.shops[0].level))
      )
        continue;
      operate(g, i, true);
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
      !valid({ ...g, bins: [[], [], []] }, fresh()) ||
      g.version !== 8 ||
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
      g.contract > 24 ||
      g.deadline > g.time + 90 ||
      g.offer > g.time + 120 ||
      g.stars > Math.floor(g.time / 120) + 1 ||
      (g.stage === 4 && g.stars < 32) ||
      (g.modules && !g.stage)
    )
      return fresh();
    return g;
  } catch {
    return fresh();
  }
}
