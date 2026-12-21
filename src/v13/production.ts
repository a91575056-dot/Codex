import type { Game } from "./game";
import { marketDemand, ticket } from "./market";
export const stacks = () => [[], [], [], []] as number[][];
export const lives = [900, 95, 140, 220];
export const source = [0, 1, 2, 4];
// Shelf tokens contain absolute expiry and quality. The recipe remains in bins for the renderer.
export function finishLots(g: Game) {
  for (let b = 0; b < 4; b++) {
    const meta = g.shelf[b];
    while (meta.length && Math.floor(meta[0] / 10) <= g.time) {
      meta.shift();
      if (!b) g.raw--;
      else g.bins[b - 1].shift();
      g.today.waste++;
      g.wasted++;
    }
    const pending = g.pending[b];
    if (!pending.length || g.jobs[source[b]] > g.time) continue;
    for (const code of pending) {
      if (!b) g.raw++;
      else g.bins[b - 1].push(Math.floor(code / 10));
      meta.push((g.time + lives[b]) * 10 + (code % 10));
    }
    pending.length = 0;
  }
}
export function reserveInputs(g: Game, b: number, n: number) {
  const lot = b === 1 ? Array(n).fill(g.recipe) : g.bins[b - 2].splice(0, n);
  if (b === 1) g.raw -= n;
  const meta = g.shelf[b - 1].splice(0, n);
  g.pending[b] = lot.map((q: number, i: number) => {
    const station = source[b],
      gain = b === 2 && g.equipment[2] >= 2 && g.wear[2] < 60 ? 1 : 0;
    return (
      q * 10 +
      Math.max(
        1,
        Math.min(3, (meta[i] % 10) + gain - Number(g.wear[station] >= 80)),
      )
    );
  });
}
// Before the factory, a courier picks up matching orders at the counter.
function pickup(g: Game) {
  return g.stage < 3 && g.contract > 0 && g.bins[2].includes(g.grade);
}
function buyer(g: Game) {
  return g.line.findIndex((guest) =>
    g.bins[2].some((q, j) => marketDemand(g, q, g.shelf[3][j] % 10, guest) > 0),
  );
}
export function salePlan(g: Game, max: number) {
  const guest = g.line[buyer(g)],
    result: number[] = [];
  if (pickup(g))
    return g.bins[2]
      .flatMap((q, j) => (q === g.grade ? [j] : []))
      .slice(0, Math.min(max, g.contract));
  if (!guest) return result;
  const wanted = g.contract && g.stage < 3 ? g.grade : guest.want;
  const bin = g.bins[2];
  for (let pass = 0; pass < 2; pass++)
    for (let j = 0; j < bin.length; j++) {
      const q = bin[j];
      if ((q === wanted) !== (pass === 0)) continue;
      const grade = g.shelf[3][j] % 10;
      const demand = marketDemand(g, q, grade, guest);
      if (!demand || result.length >= demand + Number(g.route === 1)) continue;
      if (result.length && bin[result[0]] !== q) continue;
      result.push(j);
      if (result.length >= max) return result;
    }
  return result;
}
export function retail(g: Game, max: number) {
  if (pickup(g)) {
    const ids = salePlan(g, max);
    for (const j of ids.reverse()) {
      g.shelf[3].splice(j, 1);
      g.bins[2].splice(j, 1);
    }
    g.cash += ids.length * (7 + 2 * g.grade);
    return ids.map(() => g.grade);
  }
  const ids = salePlan(g, max),
    guest = g.line.splice(buyer(g), 1)[0];
  const q = g.bins[2][ids[0]],
    lot: number[] = [];
  let quality = 0;
  for (const j of ids.reverse()) {
    quality += g.shelf[3].splice(j, 1)[0] % 10;
    lot.push(g.bins[2].splice(j, 1)[0]);
  }
  const good = quality >= lot.length * (guest.kind === 2 ? 3 : 2);
  const happy = q === guest.want && (good || guest.kind === 0);
  const fast = g.time - guest.arrival < 25;
  g.reputation = Math.max(
    0,
    Math.min(
      100,
      g.reputation + (happy ? (fast ? 4 : 2) : q === guest.want ? 0 : -1),
    ),
  );
  if (happy) g.happy++;
  g.cash +=
    lot.length * ticket(g, q) +
    (happy
      ? guest.vip
        ? 24 + (g.route === 1 && g.tech[1] >= 1 ? 4 : 0)
        : fast
          ? 3
          : 1
      : 0);
  return lot;
}
export function validStock(g: Game, capacity: number, rawCap: number) {
  return (
    [g.pending, g.shelf].every(
      (a) => Array.isArray(a) && a.length === 4 && a.every(Array.isArray),
    ) &&
    source.every((station, b) => {
      const meta = g.shelf[b],
        pending = g.pending[b];
      return (
        meta.length === (b ? g.bins[b - 1].length : g.raw) &&
        meta.length + pending.length <= (b ? capacity : rawCap) &&
        meta.every(
          (v, i) =>
            Number.isSafeInteger(v) &&
            v % 10 >= 1 &&
            v % 10 <= 3 &&
            v >= (g.time + 1) * 10 &&
            v < (g.time + lives[b] + 1) * 10 &&
            (!i || Math.floor(v / 10) >= Math.floor(meta[i - 1] / 10)),
        ) &&
        (!pending.length || g.jobs[station] > g.time) &&
        pending.every(
          (v) =>
            Number.isSafeInteger(v) &&
            v > 0 &&
            v % 10 >= 1 &&
            v % 10 <= 3 &&
            v < (b ? 30 : 10),
        )
      );
    })
  );
}
