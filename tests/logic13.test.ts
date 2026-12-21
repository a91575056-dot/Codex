import test from "node:test";
import assert from "node:assert/strict";
import {
  act,
  advance,
  backup,
  canExpand,
  flour,
  fresh,
  load,
  operate,
  readBackup,
  resume,
  quantity,
} from "../src/v13/game.ts";
import { movement, net } from "../src/v13/finance.ts";
import { customer, marketDemand } from "../src/v13/market.ts";
import { tasks } from "../src/v13/journal.ts";

function baked() {
  const g = fresh();
  g.batch = 1;
  for (const [i, t] of [
    [1, 5],
    [2, 7],
    [4, 4],
  ]) {
    assert.ok(act(g, "post", i));
    assert.equal(g.bins.flat().length, 0);
    advance(g, t - 1);
    assert.deepEqual(load(JSON.stringify(g)), g);
    assert.equal(g.bins.flat().length, 0);
    advance(g, 1);
    assert.equal(g.bins.flat().length, 2);
  }
  return g;
}
test("V13 · rezervare, finalizare și vânzare o singură dată", () => {
  const g = baked();
  assert.equal(g.raw, 10);
  assert.ok(act(g, "post", 3));
  assert.equal(g.cash, 43);
  assert.equal(g.sold, 2);
  assert.equal(g.today.revenue, 19);
  const before = structuredClone(g);
  assert.ok(!act(g, "post", 3));
  assert.deepEqual(g, before);
  assert.equal(tasks(g).length, 48);
  assert.ok(act(g, "claim", 36));
  assert.ok(!act(g, "claim", 36));
});
test("V13 · buget, preț, calitate și prioritatea clienților eligibili", () => {
  const g = baked();
  g.line = [customer(3, g.time, 0)];
  assert.equal(quantity(g, 3), 2);
  assert.ok(act(g, "price", 2));
  assert.equal(quantity(g, 3), 0);
  g.line.push(customer(5, g.time, 0));
  assert.ok(operate(g, 3));
  assert.equal(g.line[0].kind, 0);
  act(g, "price", 1);
  assert.ok(marketDemand(g, 0, 3) > marketDemand(g, 0, 1));
});
test("V13 · expirare FIFO și salvare coruptă", () => {
  const g = baked();
  g.stamp = 123;
  assert.deepEqual(readBackup(backup(g), 123), g);
  const invalid = structuredClone(g);
  invalid.shelf[3].pop();
  assert.throws(() => readBackup(backup(invalid), 123));
  advance(g, 219);
  assert.equal(g.wasted, 0);
  advance(g, 1);
  assert.equal(g.wasted, 2);
  assert.equal(g.bins[2].length, 0);
});
test("V13 · credit, finanțare, capital și cheltuieli periodice", () => {
  const g = fresh();
  assert.ok(act(g, "credit"));
  assert.ok(!act(g, "credit"));
  assert.ok(act(g, "upgrade", 1));
  assert.equal(net(g.today), 0);
  advance(g, 180);
  assert.equal(g.yesterday.interest, 7);
  assert.equal(g.yesterday.capital, 48);
  assert.equal(net(g.yesterday), -10);
  assert.equal(g.yesterday.opening + movement(g.yesterday), g.cash);
  assert.equal(g.loan, 150);
});
test("V13 · datorie, recuperare și acces la extindere", () => {
  const g = fresh();
  advance(g, 1440);
  act(g, "review");
  advance(g, 180);
  assert.equal(g.cash, 0);
  assert.equal(g.arrears, 3);
  assert.ok(act(g, "rescue"));
  assert.ok(!act(g, "rescue"));
  for (const i of [1, 2, 4, 3]) {
    assert.ok(operate(g, i));
    advance(g, g.jobs[i] - g.time);
  }
  assert.ok(g.cash > 0);
  act(g, "pay");
  assert.equal(g.arrears, 0);
  Object.assign(g, { cash: 500, sold: 10, reputation: 70 });
  assert.ok(!canExpand(g));
  g.profits = 100;
  assert.ok(canExpand(g));
});
test("V13 · livrare și preparare Zori, ceasuri independente", () => {
  const g = fresh();
  Object.assign(g, { stage: 2, cash: 5000 });
  assert.ok(act(g, "open", 0));
  assert.ok(act(g, "supply", 0));
  const b = g.shops[0];
  assert.equal(b.stock, 0);
  advance(g, 4);
  assert.equal(b.stock, 8);
  assert.ok(act(g, "craft", 0));
  assert.equal(b.ready, 0);
  advance(g, 4);
  assert.ok(act(g, "sell", 0));
  assert.ok(g.today.revenue > 0);
  assert.equal(g.today.materials, 24);
});
test("V13 · prețul furnizorului se fixează la comandă", () => {
  const g = fresh();
  g.stage = 1;
  g.raw = 0;
  g.shelf[0] = [];
  assert.ok(act(g, "mill", 1));
  assert.equal(flour(g).price, 1);
  assert.ok(operate(g, 0));
  advance(g, 10);
  assert.equal(g.raw, 0);
  advance(g, 1);
  assert.equal(g.raw, 8);
  assert.equal(g.shelf[0][0] % 10, 1);
  advance(g, 320);
  assert.equal(flour(g).price, 2);
});
test("V13 · demonstrație, experiență, promovare, revizie", () => {
  const g = fresh();
  g.stage = 1;
  g.today.opening = g.cash = 500;
  assert.ok(act(g, "hire", 1));
  advance(g, 5);
  assert.equal(g.raw, 12);
  assert.ok(act(g, "post", 1));
  advance(g, 6);
  assert.ok(g.skill[1]);
  assert.ok(!act(g, "promote", 1));
  g.skill[1] = 20;
  g.wear[1] = 70;
  assert.ok(act(g, "promote", 1));
  assert.ok(act(g, "service", 1));
  assert.equal(g.rank[1], 1);
  advance(g, 169);
  assert.equal(g.yesterday.payroll, 24);
  assert.equal(g.yesterday.repairs, 14);
  assert.equal(
    g.yesterday.closing - g.yesterday.opening,
    movement(g.yesterday),
  );
});
test("V13 · manager, offline limitat, ceas inversat și reluare deterministă", () => {
  const g = fresh();
  Object.assign(g, {
    stage: 2,
    staff: 31,
    trained: 31,
    manager: true,
    cash: 500,
    stamp: 1,
  });
  assert.ok(act(g, "autoOrder"));
  act(g, "priority", 1);
  const other = load(JSON.stringify(g));
  resume(g, 86400001);
  assert.equal(g.time, 120);
  advance(other, 120);
  other.stamp = g.stamp;
  assert.deepEqual(g, other);
  assert.equal(resume(g, 2000), 0);
  assert.deepEqual(load(JSON.stringify(g)), other);
  assert.ok(g.sold > 0);
});
test("V13 · transferul păstrează XP și cere o demonstrație nouă", () => {
  const g = fresh();
  g.stage = 1;
  g.cash = g.today.opening = 400;
  act(g, "hire", 1);
  act(g, "post", 1);
  assert.equal(act(g, "transfer", 8), false);
  advance(g, 5);
  assert.ok(act(g, "pause", 1));
  advance(g, 9);
  const xp = g.skill[1];
  assert.ok(xp > 0);
  assert.ok(act(g, "transfer", 8));
  assert.equal(g.staff, 4);
  assert.equal(g.trained, 0);
  assert.equal(g.skill[2], xp);
  assert.deepEqual(load(JSON.stringify(g)), g);
  assert.ok(act(g, "post", 2));
  assert.equal(g.trained, 4);
});
