import type { Game } from "./game";

export const materialPosts = [0, 1, 2, 4, 3] as const;
export function productionRail(g: Game) {
  const count = [g.raw, ...g.bins.map((b) => b.length), g.sold];
  return materialPosts.map((_, i) => ({
    count: count[i],
    running: g.jobs[materialPosts[i]] > g.time,
  }));
}

export type MaterialRun = {
  from: number;
  to: number;
  kind: number;
  amount: number;
};
export function readRuns(g: Game) {
  return [g.jobs[0], g.jobs[1], g.jobs[2], g.jobs[4], g.sold];
}

// Visual events only: the simulation is the single owner of stock and money.
export function materialRuns(g: Game, before: number[]): MaterialRun[] {
  const stamps = readRuns(g);
  const result: MaterialRun[] = [];
  const stations = [
    [-1, 0, 4],
    [0, 1, 4],
    [1, 2, 5],
    [2, 4, -1],
  ] as const;
  stations.forEach(([from, to, kind], i) => {
    const batch = g.pending[i];
    if (stamps[i] !== before[i] && stamps[i] > g.time && batch.length) {
      result.push({
        from,
        to,
        kind: kind < 0 ? Math.floor(batch[0] / 10) : kind,
        amount: batch.length,
      });
    }
  });
  if (g.sold > before[4] && g.jobs[3] > g.time)
    result.push({ from: 4, to: 3, kind: 3, amount: g.sold - before[4] });
  return result;
}
