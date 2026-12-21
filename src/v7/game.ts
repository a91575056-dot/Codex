export const tree = [
  // cost, xp, prerequisite
  [16, 1, -1],
  [38, 3, -1],
  [70, 6, 0],
  [105, 10, 1],
  [90, 15, 0],
  [130, 20, 1],
  [340, 35, 4],
  [650, 60, 5],
  [1250, 100, 7],
  [2800, 220, 8],
  [6200, 460, 9],
];
export const fresh = () => ({
  v: 7,
  cash: 8,
  xp: 0,
  time: 0,
  owned: 0,
  taught: 0,
  stage: 0,
  left: 0,
  size: 0,
  quality: 0,
  cost: 0,
  recipe: 0,
  source: 0,
  policy: 0,
  deadline: 0,
  target: 0,
  wins: 0,
  miss: 0,
  offered: 0,
  rank: 0,
  route: 0,
  until: 0,
  stamp: 0,
  carry: 0,
});
export type Game = ReturnType<typeof fresh>;
export const has = (g: Game, i: number) => !!(g.owned & (1 << i));
export const level = (g: Game) => 1 + tree.filter((t) => g.xp >= t[1]).length;
export const event = (g: Game) => Math.floor(g.time / 120) % 4;
export const demand = (g: Game) =>
  [3, 6, 2, 4][event(g)] +
  (has(g, 3) ? 2 : 0) +
  Number(has(g, 8)) +
  Number(has(g, 9));
export const price = (g: Game) =>
  g.size * (5 + g.quality + (event(g) == 3 ? 2 : 0)) - g.cost;
export const expansion = (g: Game) => 12000 * (1 + g.rank);
// Specialise the next dispatch. Route changes never reprice an existing batch.
export function work(g: Game) {
  if (g.left) return false;
  if (g.stage === 0) {
    const premium = g.recipe === 1;
    g.size = Math.min(
      demand(g),
      2 + Number(has(g, 0)) + 2 * Number(has(g, 2)) + 2 * Number(has(g, 6)),
    );
    g.quality =
      (premium ? 4 : 0) + g.source * 2 + (premium && g.route === 1 ? 2 : 0);
    g.cost = g.size * (1 + g.source + Number(premium)) + Number(g.taught === 3);
    g.left =
      (has(g, 0) ? 2 : 3) +
      g.source -
      Number(g.route === 0 && has(g, 8) && !premium);
  } else if (g.stage === 1)
    g.left = (has(g, 2) ? 3 : 5) + (g.quality >= 4 ? 3 : 0);
  else {
    g.cash += price(g);
    g.xp += g.size;
    if (g.deadline) {
      g.target = Math.max(0, g.target - g.size);
      if (!g.target) {
        g.cash += g.route === 2 ? 230 : 135;
        g.wins++;
        g.deadline = 0;
      }
    }
    g.size = 0;
  }
  if (has(g, 4) && g.stage === 1) g.taught |= 1;
  if (has(g, 5) && g.stage === 2) g.taught |= 2;
  g.stage = (g.stage + 1) % 3;
  return true;
}
export function buy(g: Game, i: number) {
  if (i === tree.length) {
    if (
      !has(g, 10) ||
      g.rank >= 30 ||
      g.cash < expansion(g) ||
      g.wins <= g.rank
    )
      return false;
    g.cash -= expansion(g);
    g.rank++;
    return true;
  }
  const t = tree[i];
  if (
    !t ||
    has(g, i) ||
    g.cash < t[0] ||
    g.xp < t[1] ||
    (t[2] >= 0 && !has(g, t[2])) ||
    (i === 7 && g.taught !== 3)
  )
    return false;
  g.cash -= t[0];
  g.owned |= 1 << i;
  if (i === 1) g.recipe = 1;
  return true;
}
export function act(g: Game, id: string) {
  if (id === "work") return work(g);
  if (id.startsWith("buy")) return buy(g, Number(id.slice(3)));
  if (id === "route" && has(g, 8) && g.time >= g.until) {
    g.route = (g.route + 1) % 3;
    g.until = g.time + 60;
  } else if (id === "source" && g.xp >= 10) g.source ^= 1;
  else if (id === "recipe" && has(g, 1)) g.recipe ^= 1;
  else if (id === "policy" && has(g, 7)) g.policy ^= 1;
  else if (
    id === "contract" &&
    g.xp >= 25 &&
    !g.deadline &&
    g.cash >= 35 &&
    g.time >= g.offered
  ) {
    g.cash -= 35;
    g.deadline = g.time + 60;
    g.target = 24;
    g.offered = g.time + 120;
  } else return false;
  return true;
}
// One deterministic clock. Offline time is converted to the same command at reduced speed.
export function advance(g: Game, seconds: number) {
  if (!Number.isSafeInteger(seconds) || seconds < 1 || seconds > 14400) return;
  for (let i = 0; i < seconds; i++) {
    g.time++;
    if (g.left) g.left--;
    if (g.deadline && g.time >= g.deadline) {
      g.miss++;
      g.deadline = g.target = 0;
    }
    if (g.time % 30 === 0)
      g.cash +=
        Number(has(g, 8)) * 12 +
        Number(has(g, 9)) * 22 +
        Number(has(g, 10)) * 30 +
        g.rank * 5;
    if (!g.left) {
      if (g.stage === 0 && has(g, 7) && g.policy)
        g.recipe = Number(event(g) !== 1 && !g.deadline);
      if (
        g.taught & (g.stage === 2 ? 2 : 1) ||
        (g.stage === 1 && has(g, 2) && (!has(g, 4) || !!(g.taught & 1)))
      )
        work(g);
    }
  }
}
export function resume(g: Game, now: number) {
  if (!Number.isSafeInteger(now) || now <= g.stamp) return 0;
  const delta = g.stamp ? Math.min(14400000, now - g.stamp) : 0;
  g.stamp = now;
  if (!has(g, 7)) return 0;
  const elapsed = delta + g.carry;
  g.carry = elapsed % 4000;
  const before = g.cash;
  advance(g, Math.floor(elapsed / 4000));
  return g.cash - before;
}
export function load(raw: string | null) {
  const clean = fresh();
  try {
    const g = JSON.parse(raw || "");
    if (
      Object.keys(g).length !== Object.keys(clean).length ||
      !Object.keys(clean).every((k) => Number.isSafeInteger(g[k]) && g[k] >= 0)
    )
      return clean;
    if (
      g.v !== 7 ||
      g.stage > 2 ||
      g.left > 8 ||
      g.taught > 3 ||
      g.rank > 30 ||
      g.owned >= 1 << tree.length ||
      g.carry >= 4000 ||
      g.size > 7 ||
      g.quality > 8 ||
      g.route > 2 ||
      (g.route && !has(g, 8)) ||
      g.cost > 22 ||
      g.recipe > 1 ||
      g.source > 1 ||
      g.policy > 1 ||
      g.target > 24 ||
      (g.deadline && g.deadline <= g.time)
    )
      return clean;
    if (
      tree.some(
        ([, xp, p], i) => has(g, i) && (g.xp < xp || (p >= 0 && !has(g, p))),
      ) ||
      (g.taught & 1 && !has(g, 4)) ||
      (g.taught & 2 && !has(g, 5)) ||
      (has(g, 7) && g.taught !== 3) ||
      (g.rank && !has(g, 10))
    )
      return clean;
    return g as Game;
  } catch {
    return clean;
  }
}
