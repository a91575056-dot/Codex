// Identical industrial equipment for the two trials. Only the handover between recipes differs.
import assert from "node:assert/strict";
import { fresh, advance, act, load } from "../src/v11/game.ts";
for (const handsOn of [false, true]) {
  const g = {
    ...fresh(),
    stage: 3,
    raw: 24,
    cash: 5000,
    manager: true,
    priority: 1,
    staff: 63,
    trained: 63,
    modules: 63,
    equipment: [2, 2, 2, 2, 2, 2],
    pace: [0, 1, 1, 0, 1, 1],
  };
  assert.ok(act(g, "gala"));
  for (let second = 0; second < 90; second++) {
    if (handsOn && g.vip && !g.second && g.recipe !== g.grade)
      assert.ok(act(g, "recipe", g.grade));
    advance(g, 1);
    assert.deepEqual(load(JSON.stringify(g)), g);
  }
  console.log(handsOn ? "handover" : "automatic", g.galas, g.failed, g.cash);
  assert.equal(g.galas, Number(handsOn));
  assert.equal(g.failed, Number(!handsOn));
}
