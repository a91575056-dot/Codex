import test from "node:test";
import assert from "node:assert/strict";
import { firstShift } from "../src/v13/first-shift.ts";
import { fresh, act, advance } from "../src/v13/game.ts";

test("guide follows actual dough, baking and packaging; it does not fabricate progress", () => {
  const g = fresh();
  assert.equal(firstShift(g)?.id, 1);
  assert.equal(act(g, "post", 1), true);
  assert.ok((firstShift(g)?.seconds ?? 0) > 0);
  advance(g, 6);
  assert.equal(firstShift(g)?.id, 2);
  assert.equal(act(g, "post", 2), true);
  assert.ok((firstShift(g)?.seconds ?? 0) > 0);
  advance(g, 8);
  assert.equal(firstShift(g)?.id, 4);
  assert.equal(act(g, "post", 4), true);
  advance(g, 5);
  assert.equal(firstShift(g)?.id, 3);
  assert.equal(act(g, "post", 3), true);
  assert.ok(g.sold > 0);
  assert.equal(firstShift(g), null);
});
test("existing stage, completed sale, and a closed shift are never put in the newcomer guide", () => {
  assert.equal(firstShift({ ...fresh(), stage: 1 }), null);
  assert.equal(firstShift({ ...fresh(), sold: 8 }), null);
  assert.equal(firstShift({ ...fresh(), shift: 0 }), null);
});
test("empty stock leads to supply, not to a dead mixing button", () => {
  const g = fresh();
  g.raw = 0;
  assert.equal(firstShift(g)?.id, 0);
  g.cash = 0;
  assert.equal(firstShift(g)?.rescue, true);
});
