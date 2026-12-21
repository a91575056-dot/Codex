import { Game, stages, available } from "./game.ts";
export type Pt = { x: number; z: number };
export type Box = Pt & { w: number; d: number };
export function spots(g: Game) {
  const k = g.stage;
  const r = stages[k].width / 2;
  if (k >= 3)
    return [
      [-4.85, -3.1],
      [-2.44, -3.1],
      [0, -3.1],
      [0.25, 2.16],
      [2.44, -3.1],
      [4.85, -3.1],
      [-5.54, 0.04],
      [5.54, 0.04],
      [-3.05, 2.16],
    ].map(([x, z]) => ({ x, z }));
  const xs =
    k === 0 ? [2.15, -2.15, 0] : k === 1 ? [2.7, -2.7, 0] : [2.65, -2.65, 0];
  const points = [
    { x: xs[0], z: -3.1 },
    { x: xs[1], z: -3.1 },
    { x: 0, z: -3.1 },
    { x: 1, z: 2.16 },
    { x: -1.88, z: 2.16 },
  ];
  if (k >= 1) points.push({ x: r - 1.16, z: 0.04 });
  if (k >= 2) points.push({ x: -r + 1.16, z: 0.04 });
  if (k >= 3) points.push({ x: r - 1.3, z: -3.1 }, { x: -r + 1.3, z: -3.1 });
  return points;
}
export const post = (g: Game, i: number) =>
  g.positions[i]
    ? {
        x: (Math.floor(g.positions[i] / 100) - 50) / 4,
        z: ((g.positions[i] % 100) - 50) / 4,
      }
    : spots(g)[g.slots[i]];
export function blocks(g: Game) {
  return g.slots.flatMap((s, i) =>
    available(g, i)
      ? [
          {
            ...post(g, i),
            w: i === 3 ? 3.1 : g.turns[i] % 2 ? 1.22 : 1.86,
            d: g.turns[i] % 2 ? 1.86 : 1.22,
          },
        ]
      : [],
  );
}
export function free(p: Pt, boxes: Box[], half: number) {
  return (
    Math.abs(p.x) <= half - 0.32 &&
    p.z >= -3.55 &&
    p.z <= 3.53 &&
    !boxes.some(
      (b) =>
        Math.abs(b.x - p.x) < b.w / 2 + 0.24 &&
        Math.abs(b.z - p.z) < b.d / 2 + 0.24,
    )
  );
}
export function move(g: Game, i: number, s: number) {
  if (
    !Number.isInteger(i) ||
    i < 0 ||
    !available(g, i) ||
    i === 3 ||
    !Number.isInteger(s) ||
    !spots(g)[s] ||
    g.slots.some((v, k) => v === s && available(g, k))
  )
    return false;
  const draft = {
    ...g,
    positions: g.positions.slice(),
    slots: g.slots.slice(),
  };
  draft.positions[i] = 0;
  draft.slots[i] = s;
  if (!validPlan(draft)) return false;
  g.positions = draft.positions;
  const other = g.slots[i];
  g.slots[i] = s;
  if (g.stage < 3 && g.slots[5] === s) g.slots[5] = other;
  return true;
}
// 25 cm walk grid. Pick the closest reachable point when the target is a workstation.
export function route(from: Pt, to: Pt, boxes: Box[], half: number) {
  const start = {
    x: Math.round(from.x * 4) / 4,
    z: Math.round(from.z * 4) / 4,
  };
  type Cell = Pt & { prev?: Cell };
  const q: Cell[] = [start],
    seen = new Set([start.x * 1000 + start.z]);
  let best = q[0],
    distance = Infinity;
  for (let n = 0; n < q.length; n++) {
    const c = q[n],
      d = (c.x - to.x) ** 2 + (c.z - to.z) ** 2;
    if (d < distance) {
      best = c;
      distance = d;
      if (d < 0.016) break;
    }
    for (const [x, z] of [
      [c.x + 0.25, c.z],
      [c.x - 0.25, c.z],
      [c.x, c.z + 0.25],
      [c.x, c.z - 0.25],
    ]) {
      const key = x * 1000 + z;
      if (seen.has(key)) continue;
      seen.add(key);
      if (free({ x, z }, boxes, half)) q.push({ x, z, prev: c });
    }
  }
  const result: Pt[] = [];
  for (let c: Cell | undefined = best; c?.prev; c = c.prev)
    result.push({ x: c.x, z: c.z });
  return result.reverse();
}
// Encoded in quarter metres. Zero is the station's architectural anchor.
export function placeAt(g: Game, i: number, p: Pt) {
  if (
    !g.stage ||
    !available(g, i) ||
    i === 3 ||
    !Number.isInteger(i) ||
    i < 0 ||
    !Number.isFinite(p.x) ||
    !Number.isFinite(p.z) ||
    Math.abs(p.x) > 10 ||
    Math.abs(p.z) > 4
  )
    return false;
  const n = (Math.round(p.x * 4) + 50) * 100 + Math.round(p.z * 4) + 50;
  if (g.positions[i] === n) return false;
  const draft = { ...g, positions: g.positions.slice() };
  draft.positions[i] = n;
  if (!validPlan(draft)) return false;
  g.positions = draft.positions;
  return true;
}
export function validPlan(g: Game) {
  if (!g.positions.some(Boolean) && !g.turns.some(Boolean)) return true;
  if (
    !g.stage ||
    g.positions[3] ||
    g.positions.some((v, i) => v && !available(g, i))
  )
    return false;
  const boxes = blocks(g),
    half = stages[g.stage].width / 2;
  const origin = { x: 0, z: 0 };
  if (!free(origin, boxes, half)) return false;
  return boxes.every((b, i) => {
    if (Math.abs(b.x) + b.w / 2 > half || b.z < -3.25 || b.z > 2.45)
      return false;
    if (
      boxes.some(
        (q, j) =>
          j !== i &&
          Math.abs(q.x - b.x) < (q.w + b.w) / 2 + 0.08 &&
          Math.abs(q.z - b.z) < (q.d + b.d) / 2 + 0.08,
      )
    )
      return false;
    const end = { x: b.x, z: b.z + (b.z > 1 ? -1 : 1) * (b.d / 2 + 0.39) };
    const last = route(origin, end, boxes, half).at(-1) || origin;
    return Math.hypot(last.x - end.x, last.z - end.z) < 0.32;
  });
}
