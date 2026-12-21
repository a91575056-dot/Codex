import { fresh, act, advance, buy, has, load } from "../src/v7/game.ts";
import assert from "node:assert/strict";
for (const [route, plan] of [
  [0, [0, 2, 4, 1, 3, 5, 6]],
  [1, [1, 0, 4, 3, 2, 5, 6]],
  [2, [0, 1, 5, 4, 3, 2, 6]],
]) {
  const g = fresh();
  let automated = 0,
    taps = 0;
  for (let t = 1; t <= 7200; t++) {
    const next = [...plan, 7, 8, 9, 10, 11].find((i) => !has(g, i));
    buy(g, next);
    if (has(g, 8) && g.route !== route) act(g, "route");
    if (g.recipe !== Number(route === 1) && has(g, 1)) act(g, "recipe");
    if (route === 1 && !g.source) act(g, "source");
    if (g.taught === 3 && !automated) automated = t;
    if (!g.left && g.taught !== 3 && act(g, "work")) taps++;
    if (route === 2 || has(g, 10)) act(g, "contract");
    advance(g, 1);
    if ([300, 900, 1800, 7200].includes(t)) {
      assert.deepEqual(load(JSON.stringify(g)), g);
      console.log(
        [
          route,
          t / 60,
          g.cash,
          g.xp,
          automated,
          taps,
          g.wins,
          g.miss,
          g.rank,
        ].join(" | "),
      );
    }
  }
  assert.ok(g.rank >= 1 && automated < 900);
}
