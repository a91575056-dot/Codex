import type { Game } from "./game";
export const season = (g: Game) => Math.floor(g.time / 180) % 4;
export const rival = (g: Game) =>
  [8, 6, 11, 9][season(g)] + [0, 1, -1][Math.floor(g.time / 60) % 3];
export const quality = (g: Game) => (g.mill === 2 ? 3 : g.mill === 1 ? 1 : 2);
export const ticket = (g: Game, q: number) =>
  [6, 8, 11][g.prices[q]] +
  q * (g.route === 1 ? 4 + Math.floor(g.tech[1] / 2) : 3);
export const customer = (serial: number, time: number, stage: number) => {
  const kind = serial % 5 === 0 ? 2 : serial % 3 === 0 ? 0 : 1;
  const want = serial % (1 + Math.min(2, stage));
  const patience = [43, 65, 52][kind];
  return {
    want,
    expires: time + patience,
    vip: kind === 2,
    kind,
    budget: [8, 11, 17][kind] + want * 4,
    arrival: time,
  };
};
export function marketDemand(
  g: Game,
  q: number,
  grade: number,
  guest = g.line[0],
) {
  if (!guest) return 0;
  const price = ticket(g, q);
  if (price > guest.budget + (guest.kind === 2 ? grade : 0)) return 0;
  const gap = price - q * 3 - rival(g);
  const sensitivity = [1.5, 1, 0.5][guest.kind];
  const score =
    [4, 3, 6, 4][season(g)] +
    (grade - 2) +
    (g.reputation >= 85 ? 1 : g.reputation < 35 ? -1 : 0) -
    Math.round(gap * sensitivity);
  return Math.max(1, score);
}
export const demand = (g: Game) => marketDemand(g, g.recipe, quality(g));
