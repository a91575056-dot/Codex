import test from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  act,
  buy,
  advance,
  load,
  resume,
  work,
  tree,
} from "../src/v7/game.ts";
function managed() {
  const g = fresh();
  g.cash = 50000;
  g.xp = 700;
  for (let i = 0; i <= 6; i++) assert.ok(buy(g, i));
  assert.equal(buy(g, 7), false);
  work(g);
  advance(g, 2);
  work(g);
  advance(g, 6);
  work(g);
  assert.equal(g.taught, 3);
  assert.ok(buy(g, 7));
  return g;
}
test("V7 · duplicate input and first reinvestment", () => {
  const g = fresh();
  work(g);
  const before = { ...g };
  assert.equal(work(g), false);
  assert.deepEqual(g, before);
  advance(g, 3);
  work(g);
  advance(g, 5);
  work(g);
  assert.ok(buy(g, 0));
  assert.equal(g.cash, 0);
  assert.ok(!buy(g, 0));
  assert.ok(work(g));
});
test("V7 · deterministic offline cap, rollback and recovery", () => {
  const g = managed(),
    copy = { ...g };
  resume(g, 1000);
  resume(g, 86401000);
  advance(copy, 3600);
  assert.deepEqual({ ...g, stamp: 0 }, copy);
  assert.equal(resume(g, 8000), 0);
  assert.equal(resume(g, 86401000), 0);
  assert.equal(g.time, 3608);
  assert.deepEqual(load(JSON.stringify(g)), g);
  assert.deepEqual(load('{"v":6}'), fresh());
  assert.deepEqual(load(JSON.stringify({ ...g, cash: -1 })), fresh());
});
test("V7 · expired order and recovery without borrowing", () => {
  const g = { ...fresh(), cash: 35, xp: 26 };
  assert.ok(act(g, "contract"));
  assert.ok(!act(g, "contract"));
  advance(g, 60);
  assert.equal(g.miss, 1);
  assert.equal(g.cash, 0);
  work(g);
  advance(g, 3);
  work(g);
  advance(g, 5);
  work(g);
  assert.equal(g.cash, 8);
});
test("V7 · all unlocks, maximum franchise network and reload", () => {
  const g = managed();
  for (let i = 8; i < tree.length; i++) assert.ok(buy(g, i));
  assert.ok(!buy(g, 11));
  g.cash = 6000000;
  g.wins = 30;
  for (let i = 0; i < 30; i++) assert.ok(buy(g, 11));
  assert.ok(!buy(g, 11));
  assert.deepEqual(load(JSON.stringify(g)), g);
});
test("V7 · bulk commands equal one-second steps, menu respects current batch", () => {
  const g = managed();
  act(g, "policy");
  act(g, "contract");
  const other = { ...g };
  advance(g, 7200);
  for (let i = 0; i < 7200; i++) advance(other, 1);
  assert.deepEqual(g, other);
  const before = g.cost;
  act(g, "source");
  assert.equal(g.cost, before);
});
