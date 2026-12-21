import test from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  load,
  act,
  advance,
  cap,
  resume,
  canExpand,
} from "../src/v12/game.ts";
import { route, blocks, free, spots } from "../src/v12/layout.ts";
test("V12 • three lots and cancellation do not teach an absent employee", () => {
  const g = fresh();
  assert.ok(act(g, "post", 1));
  assert.ok(!act(g, "post", 1));
  advance(g, 20);
  assert.equal(g.raw, 6);
  assert.equal(g.bins[0].length, 6);
  assert.ok(act(g, "post", 2));
  assert.ok(act(g, "stop", 2));
  advance(g, 30);
  assert.equal(g.bins[1].length, 2);
  assert.equal(g.trained, 0);
});
test("V12 • manual sale, training, pause, batch repeat and save replay", () => {
  const g = fresh();
  g.stage = 1;
  g.cash = 300;
  assert.ok(act(g, "hire", 1));
  advance(g, 2);
  assert.equal(g.skill[1], 0);
  assert.ok(act(g, "post", 1));
  advance(g, 9);
  assert.ok(g.skill[1] > 0);
  act(g, "pause", 1);
  for (const i of [2, 4, 3]) assert.ok(act(g, "post", i));
  assert.equal(g.happy, 1);
  const copy = load(JSON.stringify(g));
  advance(g, 360);
  for (let j = 0; j < 360; j++) advance(copy, 1);
  assert.deepEqual(g, copy);
});
test("V12 • wrong product does not fulfil a contract, client loss, rescue", () => {
  const g = { ...fresh(), stage: 2, cash: 20 };
  act(g, "contract");
  const target = g.contract;
  g.bins[2] = [2];
  act(g, "post", 3);
  assert.equal(g.contract, target);
  advance(g, 100);
  assert.equal(g.failed, 1);
  assert.ok(g.lost > 0);
  g.cash = 0;
  g.raw = 0;
  assert.ok(act(g, "rescue"));
  assert.ok(!act(g, "rescue"));
});
test("V12 • gala specifies a second recipe and never pays twice", () => {
  const g = { ...fresh(), stage: 3, cash: 200 };
  assert.ok(act(g, "gala"));
  assert.ok(!act(g, "contract"));
  g.contract = 1;
  g.bins[2] = [0];
  assert.ok(act(g, "post", 5));
  assert.equal(g.grade, 1);
  assert.ok(!g.stars);
  g.contract = 1;
  g.bins[2] = [1];
  advance(g, 10);
  assert.equal(g.stars, 2);
  assert.equal(g.galas, 1);
  assert.deepEqual(load(JSON.stringify(g)), g);
  advance(g, 100);
  assert.equal(g.stars, 2);
});
test("V12 • expansion requires trading capabilities, not only money", () => {
  const g = {
    ...fresh(),
    stage: 3,
    manager: true,
    trained: 31,
    staff: 31,
    cash: 50000,
    stars: 50,
    sold: 3600,
    time: 7000,
  };
  assert.ok(!canExpand(g));
  Object.assign(g, {
    delivered: 500,
    medals: [11, 11, 18],
    galas: 3,
    tech: [3, 0, 0],
  });
  g.shops.forEach((b) => {
    b.level = 1;
    b.sold = 50;
  });
  assert.ok(act(g, "expand"));
  assert.ok(act(g, "partner"));
  assert.ok(act(g, "employ", 2));
  advance(g, 50);
  assert.ok(g.outlets[0].expenses > 0);
  assert.ok(g.outlets[0].sold);
  assert.deepEqual(load(JSON.stringify(g)), g);
});
test("V12 • shift limit, tamper cases and offline replay", () => {
  const g = {
    ...fresh(),
    stage: 2,
    cash: 100,
    staff: 31,
    trained: 31,
    manager: true,
  };
  resume(g, 3000);
  resume(g, 86400000);
  assert.equal(g.time, 1440);
  const cash = g.cash;
  advance(g, 7200);
  resume(g, 7000);
  assert.equal(g.cash, cash);
  assert.ok(act(g, "review"));
  assert.ok(!act(g, "review"));
  assert.deepEqual(load(JSON.stringify(g)), g);
  for (const bad of [
    { version: 8 },
    { batch: 6 },
    { priority: 4 },
    { repeats: [-1] },
    { outlets: [{}] },
    { line: [null] },
    { shift: 5000 },
  ]) {
    assert.deepEqual(load(JSON.stringify({ ...g, ...bad })), fresh());
  }
});
test("V12 • all factory bays can be reached from the central aisle", () => {
  const g = { ...fresh(), stage: 3 };
  for (const p of spots(g)) {
    const end = { x: p.x, z: p.z + (p.z > 1 ? -1 : 1) },
      path = route({ x: 0, z: 0 }, end, blocks(g), 7.5);
    assert.ok(path.every((point) => free(point, blocks(g), 7.5)));
    const last = path.at(-1)!;
    assert.ok(Math.hypot(last.x - p.x, last.z - p.z) < 1.55);
  }
  const c = cap(g, 1);
  g.cash = 1100;
  assert.ok(act(g, "tech", 0));
  assert.equal(cap(g, 1), c + 1);
});
test("V12 • emergency flour can reach checkout even when all stations are in rush mode", () => {
  const g = { ...fresh(), raw: 0, cash: 0, pace: [1, 1, 1, 1, 1, 1] };
  assert.ok(act(g, "rescue"));
  for (const i of [1, 2, 4, 3]) assert.ok(act(g, "post", i));
  assert.ok(g.cash > 0);
});
import { calendar, tasks } from "../src/v12/journal.ts";
test("V12 • 36 trophies, five chapters, two side goals and UTC challenges", () => {
  const g = fresh(),
    day = 86400000;
  calendar(g, day * 100);
  assert.equal(tasks(g).length, 45);
  assert.ok(tasks(g).every((t) => t.value < t.goal));
  g.happy = 5;
  g.stars = 6;
  g.medals[0] = 6;
  g.time = 800;
  g.line = [];
  assert.ok(act(g, "claim", 43));
  assert.ok(act(g, "claim", 44));
  assert.equal(g.xp, 45);
  const h = load(JSON.stringify(g));
  assert.deepEqual(h, g);
  calendar(h, day * 99);
  assert.ok(!act(h, "claim", 43));
  calendar(h, day * 101);
  assert.equal(tasks(h)[43].value, 0);
  assert.equal(h.claimed[44], 1);
  calendar(h, day * 108);
  assert.equal(tasks(h)[44].value, 0);
  assert.ok(!act(h, "claim", 44));
  h.sold = 50;
  for (const i of [0, 1, 4, 36]) assert.ok(act(h, "claim", i));
  assert.equal(h.cash, g.cash + 12);
  assert.ok(!act(h, "claim", 36));
});
test("V12 • supplier terms, locked order, replay, paint and courier", () => {
  const g = { ...fresh(), stage: 1, batch: 1, cash: 80, raw: 0 };
  assert.ok(act(g, "mill", 1));
  assert.ok(!act(g, "mill", 2));
  for (let j = 0; j < 3; j++) {
    assert.ok(act(g, "post", 0));
    assert.equal(g.raw, 8);
    assert.equal(g.jobs[0], g.time + 11);
    assert.deepEqual(load(JSON.stringify(g)), g);
    advance(g, 12);
    g.raw = 0;
  }
  assert.equal(g.cash, 44);
  assert.equal(g.mill, 0);
  assert.ok(act(g, "mill", 2));
  assert.ok(act(g, "post", 0));
  assert.equal(g.cash, 2);
  assert.equal(g.raw, 14);
  assert.ok(act(g, "paint", 2));
  assert.deepEqual(load(JSON.stringify(g)), g);
  assert.ok(!act(g, "paint", 7));
  assert.equal(load(JSON.stringify({ ...g, negotiated: 2 })).stage, 0);
});
test("V12 • low reserve doesn't lock up a courier account", () => {
  const g = { ...fresh(), stage: 1, batch: 1, cash: 2, raw: 0 };
  assert.ok(!act(g, "mill", 1));
  assert.ok(act(g, "mill", 2));
  assert.ok(act(g, "post", 0));
  assert.equal(g.cash, 0);
  assert.equal(g.raw, 1);
});
import { placeAt, post } from "../src/v12/layout.ts";
test("V12 • free layouts reject blocked exits and preserve placement on reload", () => {
  const g = { ...fresh(), stage: 1 };
  assert.ok(!placeAt(g, 1, { x: 0, z: 0 }));
  assert.ok(!placeAt(g, 1, { x: 0, z: -3.1 }));
  assert.ok(!placeAt(g, 1, { x: 9, z: -1 }));
  assert.ok(placeAt(g, 1, { x: -3.14, z: -0.75 }));
  assert.deepEqual(post(load(JSON.stringify(g)), 1), { x: -3.25, z: -0.75 });
  assert.ok(!placeAt(g, 0, { x: -3.25, z: -0.75 }));
  assert.equal(
    load(JSON.stringify({ ...g, positions: [999999, 0, 0, 0, 0, 0] })).stage,
    0,
  );
});
import {backup,readBackup} from "../src/v12/game.ts"
test("V12 • import round trip and invalid data",()=>{
 const g={...fresh(),stamp:4000}
 assert.deepEqual(readBackup(backup(g),4000),g)
 for(const bad of ["{}",backup({...g,cash:-5}),backup({...g,turns:[9]}),backup({...g,stamp:999999}),"x".repeat(70000)])assert.throws(()=>readBackup(bad,4000))
})
test("V12 • rotated station and placement survive compatible expansion",()=>{
 const g={...fresh(),stage:1,sold:80,stars:1,staff:6,trained:6,cash:1000}
 assert.ok(placeAt(g,1,{x:-3,z:-.5}))
 assert.ok(act(g,"rotate",1))
 const pos=g.positions[1]
 assert.ok(act(g,"expand"))
 assert.equal(g.positions[1],pos)
 assert.equal(g.turns[1],1)
 assert.deepEqual(load(JSON.stringify(g)),g)
})
