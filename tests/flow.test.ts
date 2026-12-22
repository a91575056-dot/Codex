import assert from "node:assert/strict";
import { test } from "node:test";
import { fresh, operate, advance } from "../src/v13/game.ts";
import { materialRuns, productionRail, readRuns } from "../src/v13/flow.ts";

test("all rendered transfers trace actual reservations and sale; no phantom state", () => {
  const g = fresh();
  const routes = [
    [1, 0, 1, 4],
    [2, 1, 2, 5],
    [4, 2, 4, 0],
    [3, 4, 3, 3],
  ];
  for (const [job, from, to, kind] of routes) {
    const before = readRuns(g);
    assert.equal(operate(g, job), true);
    const state = JSON.stringify(g);
    const runs = materialRuns(g, before);
    assert.equal(runs.length, 1);
    assert.deepEqual(
      runs.map((r) => [r.from, r.to, r.kind]),
      [[from, to, kind]],
    );
    assert.ok(runs[0].amount > 0);
    assert.equal(JSON.stringify(g), state);
    assert.deepEqual(materialRuns(g, readRuns(g)), []);
    advance(g, g.jobs[job] - g.time);
  }
  assert.equal(productionRail(g).at(-1)?.count, g.sold);
  assert.ok(g.sold > 0);
});
test("restocking animates flour only when order succeeds", () => {
  const g = fresh();
  g.raw = 0;
  g.shelf[0] = [];
  const before = readRuns(g);
  assert.equal(operate(g, 0), true);
  assert.equal(materialRuns(g, before)[0].kind, 4);
  const unchanged = readRuns(g);
  assert.equal(operate(g, 0), false);
  assert.deepEqual(materialRuns(g, unchanged), []);
});
