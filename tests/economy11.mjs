import { calendar, tasks } from "../src/v11/journal.ts";
const awards = process.argv.includes("--awards");
import {
  act,
  advance,
  canExpand,
  fresh,
  load,
  resume,
  trained,
} from "../src/v11/game.ts";
import assert from "node:assert/strict";
for (const strategy of [0, 1, 2]) {
  const g = fresh(),
    times = [];
  let next = 1,
    steps = 0;
  for (let t = 1; t <= 18000; t++) {
    if (canExpand(g)) {
      act(g, "expand");
      times.push(t);
    }
    if (g.stage) {
      if (g.route !== strategy) act(g, "route", strategy);
      if (!g.contract && strategy === 1 && g.cash > 45)
        act(g, "recipe", Math.min(2, g.stage));
      if (g.cash < 8) act(g, "recipe", 0);
      if (
        g.cash > 45 &&
        act(
          g,
          g.stage >= 3 && g.galas < 3 && Math.floor(g.time / 120) % 3 === 0
            ? "gala"
            : "contract",
        )
      ) {
        act(g, "recipe", g.grade);
        act(g, "priority", 1);
      }
      if (g.cash > 600) act(g, "tech", strategy);
      if (g.vip && !g.second) act(g, "recipe", g.grade);
      if (g.stage >= 3 && g.cash > 800)
        for (const j of [1, 2, 4, 5]) {
          act(g, "install", j);
          if (!g.pace[j]) act(g, "pace", j);
        }
      if (g.manager) act(g, "priority", 1);
      for (const i of [1, 2, 3, 0, 4, 5]) if (g.cash > 110) act(g, "hire", i);
      if (g.stage >= 2) {
        act(g, "manager");
        for (const i of [2, 1, 4, 3, 0, 5])
          if (g.cash > 200 && g.equipment[i] < (strategy === 0 ? 3 : 2))
            act(g, "upgrade", i);
        if (strategy === 2 || g.stage === 3)
          for (const i of [0, 1]) {
            if (g.cash > 1200 && g.shops[i].level < 2) act(g, "open", i);
            act(g, "employ", i);
          }
      }
    }
    act(g, "rescue");
    if (g.vip && !g.second && g.stage >= 3 && g.recipe !== g.grade)
      act(g, "recipe", g.grade);
    if (t >= next)
      for (const i of [5, 3, 4, 2, 1, 0]) {
        if (
          trained(g, i) ||
          g.repeats[i] ||
          (i === 3 && g.stage >= 3 && g.contract) ||
          (i === 0 && g.raw > 3)
        )
          continue;
        if (act(g, "post", i)) {
          steps++;
          next = t + 3;
          break;
        }
      }
    advance(g, 1);
    if (awards && t % 60 === 1) {
      calendar(g, 86400000 * 10 + t * 1000);
      tasks(g).forEach((_, i) => act(g, "claim", i));
    }
    if ([300, 1800, 3600, 7200, 18000].includes(t)) {
      assert.deepEqual(load(JSON.stringify(g)), g);
      console.log(
        [
          strategy,
          t / 60,
          g.stage + 1,
          g.sold,
          g.cash,
          g.stars,
          g.failed,
          g.delivered,
          steps,
        ].join(" | "),
      );
    }
  }
  console.log("stages", times);
  if (awards) {
    console.log(
      "xp",
      g.xp,
      "claimed",
      g.claimed.reduce((a, b) => a + b, 0),
    );
    assert.ok(g.claimed.slice(36, 42).every(Boolean));
    const outlet = load(JSON.stringify(g));
    assert.ok(act(outlet, "partner"));
    assert.ok(act(outlet, "claim", 42));
    assert.ok(act(outlet, "craft", 2));
    advance(outlet, 4);
    assert.ok(act(outlet, "sell", 2));
    assert.equal(outlet.outlets[0].sold, 1);
    assert.ok(outlet.outlets[0].expenses > 0);
    assert.deepEqual(load(JSON.stringify(outlet)), outlet);
    act(outlet, "route", 0);
    for (let i = 0; i < 6; i++) act(outlet, "upgrade", i);
    for (let i = 0; i < 3; i++)
      assert.ok(act(outlet, "tech", strategy === 0 ? 1 : 0));
    for (let tick = 0; tick < 7200 && outlet.galas < 10; tick++) {
      if (!outlet.contract && Math.floor(outlet.time / 120) % 3 === 0)
        act(outlet, "gala");
      if (outlet.contract) act(outlet, "recipe", outlet.grade);
      advance(outlet, 1);
    }
    tasks(outlet).forEach((_, i) => act(outlet, "claim", i));
    assert.ok(outlet.claimed.every(Boolean));
    assert.deepEqual(load(JSON.stringify(outlet)), outlet);
    console.log("all awards", outlet.time, outlet.xp);
  }
  assert.ok(times.length === 4 && times[3] > 3600);
  g.stamp = 1000;
  for (let d = 1; d <= 30; d++) {
    resume(g, 1000 + d * 86400000);
    for (let i = 0; i < 300; i++) {
      act(g, "contract");
      act(g, "partner");
      advance(g, 1);
    }
    g.stamp += 300000;
    if (d === 7 || d === 30) console.log(d, g.partners, g.stars, g.cash);
  }
}
// Exact same manual policy in both runs. No employees, no manager, no contracts.
for (const batch of [1, 3]) {
  const g = { ...fresh(), batch };
  let actions = 0;
  for (let t = 1; t <= 1800; t++) {
    if (canExpand(g)) act(g, "expand");
    if (t % 3 === 0)
      for (const i of [3, 4, 2, 1, 0]) {
        if (i === 0 && g.raw > 3) continue;
        if (act(g, "post", i)) {
          actions++;
          break;
        }
      }
    advance(g, 1);
    if ([300, 900, 1800].includes(t))
      console.log("manual", batch, t, actions, g.sold, g.cash);
  }
}
