import { resume, load, fresh, act, buy, advance, has } from "../src/v7/game.ts";
import assert from "node:assert/strict";
// Start at the manager milestone. One daily active check-in, no automatic purchases.
let g = {
  ...fresh(),
  owned: 255,
  xp: 200,
  taught: 3,
  policy: 1,
  cash: 0,
  stamp: 1000,
};
for (let day = 1; day <= 30; day++) {
  const offline = resume(g, day * 86400000 + 1000);
  for (let s = 0; s < 300; s++) {
    buy(
      g,
      [8, 9, 10, 11].find((i) => !has(g, i)),
    );
    act(g, "contract");
    advance(g, 1);
  }
  g.stamp += 300000;
  assert.deepEqual(load(JSON.stringify(g)), g);
  if ([1, 7, 30].includes(day))
    console.log(day, offline, g.cash, g.rank, g.wins, g.miss);
}
