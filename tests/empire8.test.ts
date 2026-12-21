import test from "node:test";
import assert from "node:assert/strict";
import {
  act,
  advance,
  available,
  cap,
  canExpand,
  fresh,
  load,
  operate,
  resume,
  stages,
} from "../src/v8/game.ts";
import { blocks, free, move, post, route, spots } from "../src/v8/layout.ts";

test("V8 · complete workshop chain and physical expansion without grant", () => {
  const g = fresh();
  for (let j = 0; j < 4; j++) {
    for (const i of [1, 2, 4, 3]) assert.ok(operate(g, i));
    advance(g, 7);
  }
  assert.equal(g.sold, 8);
  assert.ok(act(g, "expand"));
  assert.equal(g.stage, 1);
  assert.ok(move(g, 2, 5));
  assert.equal(post(g, 2).x, 3.34);
  assert.equal(move(g, 0, 5), false);
  assert.deepEqual(load(JSON.stringify(g)), g);
});
test("V8 · all stages have routes, including alternative installation bays", () => {
  for (let stage = 0; stage < 5; stage++) {
    const g = { ...fresh(), stage },
      half = stages[stage].width / 2;
    for (let i = 0; i < 6; i++) {
      if (!available(g, i)) continue;
      for (let slot = 0; slot < spots(g).length; slot++) {
        const sample = structuredClone(g);
        if (slot !== g.slots[i] && !move(sample, i, slot)) continue;
        const boxes = blocks(sample),
          p = post(sample, i);
        const path = route(
          { x: 0, z: 0 },
          { x: p.x, z: p.z + (p.z > 1 ? -1 : 1) },
          boxes,
          half,
        );
        assert.ok(path.every((point) => free(point, boxes, half)));
        const last = path.at(-1) ?? { x: 0, z: 0 };
        assert.ok(Math.hypot(last.x - p.x, last.z - p.z) < 1.55);
        assert.ok(!free(p, boxes, half));
      }
    }
  }
});
test("V8 · recipe preserved, cooldown and stock limit reject duplicate actions", () => {
  const g = { ...fresh(), stage: 2 };
  act(g, "recipe", 2);
  act(g, "post", 1);
  act(g, "recipe", 0);
  assert.deepEqual(g.bins[0], [2, 2, 2, 2]);
  const before = structuredClone(g);
  assert.ok(!act(g, "post", 1));
  assert.deepEqual(g, before);
  g.bins[0] = Array(14).fill(0);
  advance(g, 20);
  assert.ok(!act(g, "post", 1));
});
test("V8 · instruction requires work, install once, pause and recover", () => {
  const g = { ...fresh(), stage: 1, cash: 1000 };
  assert.ok(act(g, "hire", 1));
  advance(g, 8);
  assert.equal(g.bins[0].length, 0);
  const c = cap(g, 1);
  assert.ok(act(g, "install", 1));
  assert.ok(!act(g, "install", 1));
  assert.equal(cap(g, 1), c + 2);
  assert.ok(act(g, "post", 1));
  advance(g, 10);
  assert.ok(g.skill[1]);
  act(g, "pause", 1);
  const old = g.skill[1];
  advance(g, 10);
  assert.equal(g.skill[1], old);
  const empty = { ...fresh(), raw: 0, cash: 0 };
  assert.ok(act(empty, "rescue"));
  assert.ok(!act(empty, "rescue"));
});
test("V8 · dispatch reservation and reputation gate", () => {
  const g = {
    ...fresh(),
    stage: 3,
    cash: 100000,
    sold: 5000,
    stars: 31,
    staff: 31,
    trained: 31,
    manager: true,
    delivered: 40,
  };
  g.bins[2] = [0, 0];
  assert.ok(!canExpand(g));
  assert.ok(act(g, "contract"));
  assert.ok(!act(g, "contract"));
  advance(g, 1);
  assert.equal(g.bins[2].length, 2);
  assert.ok(act(g, "post", 5));
  advance(g, 89);
  assert.equal(g.failed, 1);
  assert.equal(g.stars, 31);
});
test("V8 · capped offline clock, deterministic save and branch operation", () => {
  const g = {
    ...fresh(),
    stage: 3,
    cash: 20000,
    staff: 31,
    trained: 31,
    manager: true,
  };
  for (const i of [0, 1]) {
    assert.ok(act(g, "open", i));
    assert.ok(act(g, "employ", i));
  }
  const other = structuredClone(g);
  resume(g, 100);
  resume(g, 86400100);
  resume(g, 7000);
  resume(g, 86400100);
  for (let j = 0; j < 1440; j++) advance(other, 1);
  assert.deepEqual({ ...g, stamp: 0 }, other);
  assert.ok(g.shops.every((shop) => shop.sold > 0));
  assert.deepEqual(load(JSON.stringify(g)), g);
  for (const bad of [
    { version: 7 },
    { raw: -1 },
    { equipment: [99] },
    { slots: [3, 3, 3, 3, 3, 3] },
    { bins: [[5], [], []] },
  ])
    assert.deepEqual(load(JSON.stringify({ ...g, ...bad })), fresh());
});
test("V8 · coffee pairs consume real packs, event arrangements need two batches", () => {
  const g = { ...fresh(), cash: 5000, stage: 3 };
  for (const i of [0, 1])
    for (const op of ["open", "special", "supply", "craft"]) {
      assert.ok(act(g, op, i));
      advance(g, 6);
    }
  assert.equal(act(g, "sell", 0), false);
  g.bins[2] = [1];
  assert.ok(act(g, "sell", 0));
  assert.equal(g.bins[2].length, 0);
  assert.equal(act(g, "sell", 1), false);
  assert.ok(act(g, "craft", 1));
  advance(g, 6);
  assert.ok(act(g, "sell", 1));
  assert.equal(g.shops[1].sold, 2);
});
