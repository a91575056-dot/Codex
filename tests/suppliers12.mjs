// Identical thirty minute input policy. A second run resumes every 37 seconds.
import assert from "node:assert/strict";
import {
  act,
  advance,
  fresh,
  load,
  canExpand,
  trained,
} from "../src/v12/game.ts";
import { placeAt } from "../src/v12/layout.ts";
function session(mill, resume) {
  let g = fresh(),
    deals = 0,
    manual = 0;
  for (let t = 1; t <= 1800; t++) {
    if (canExpand(g)) {
      act(g, "expand");
      if (g.stage === 1) assert.ok(placeAt(g, 1, { x: -3.25, z: -0.75 }));
    }
    if (g.stage) {
      if (mill && g.cash >= 30 && act(g, "mill", mill)) deals++;
      if (g.cash >= 90 && act(g, "contract")) act(g, "recipe", g.grade);
      for (const j of [1, 2, 3, 0, 4]) if (g.cash > 160) act(g, "hire", j);
      if (g.stage >= 2) act(g, "manager");
      if (g.cash > 450) for (const j of [1, 2, 4]) act(g, "upgrade", j);
    }
    if (t % 3 === 0) {
      for (const j of [3, 4, 2, 1, 0]) {
        if (trained(g, j) || g.repeats[j] || (j === 0 && g.raw > 3)) continue;
        if (act(g, "post", j)) {
          manual++;
          break;
        }
      }
    }
    advance(g, 1);
    if (resume && t % 37 === 0) {
      const restored = load(JSON.stringify(g));
      assert.deepEqual(restored, g);
      g = restored;
    }
  }
  assert.ok(g.time === 1800 && g.stage >= 1 && g.cash >= 0 && g.sold > 8);
  return {
    mill,
    deals,
    manual,
    sold: g.sold,
    cash: g.cash,
    stage: g.stage + 1,
    contracts: g.stars,
    failed: g.failed,
  };
}
for (const mill of [0, 1, 2]) {
  const result = session(mill, false);
  assert.deepEqual(result, session(mill, true));
  console.log(JSON.stringify(result));
}
