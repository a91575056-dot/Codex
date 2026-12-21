import { calendar, tasks } from "../src/v13/journal.ts";
const awards = process.argv.includes("--awards");
import {
  act,
  advance,
  canExpand,
  fresh,
  load,
  resume,
  trained,
} from "../src/v13/game.ts";
import assert from "node:assert/strict";
import { movement } from "../src/v13/finance.ts";
for (const policy of [0, 1, 2, 3, 4]) {
  const strategy = [0, 1, 2, 0, 2][policy];
  console.log(["Volum", "Premium", "Angro", "Prudent", "Agresiv"][policy]);
  const g = fresh(),
    times = [];
  let next = 1,
    steps = 0;
  for (let t = 1; t <= 7200; t++) {
    if (t === 1 && policy === 4) act(g, "credit");
    if (t % 30 === 0) {
      for (let i = 0; i < 6; i++) {
        if (g.wear[i] >= (policy === 3 ? 50 : 70) && g.cash > 48)
          act(g, "service", i);
        if (g.cash > 900) act(g, "promote", i);
      }
      for (let i = 0; i <= Math.min(2, g.stage); i++)
        act(
          g,
          "price",
          3 * i +
            (policy === 1 && g.line[0]?.kind !== 0 && g.bins[2].length < 6
              ? 2
              : policy === 0 && g.time % 720 < 360
                ? 0
                : 1),
        );
      if (policy === 3) act(g, "reserve", 1);
      if (policy === 1 && g.manager) act(g, "plan", 1);
      if (policy === 1 && g.stage && g.cash > 150) act(g, "mill", 2);
    }
    if (canExpand(g)) {
      act(g, "expand");
      times.push(t);
    }
    if (g.stage) {
      if (g.route !== strategy) act(g, "route", strategy);
      if (!g.contract && strategy === 1 && g.cash > 45)
        act(g, "recipe", g.line[0]?.want ?? 0);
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
      for (const i of [1, 2, 3, 0, 4, 5])
        if (g.cash > (policy === 3 ? 210 : 110)) act(g, "hire", i);
      if (g.stage >= 2) {
        act(g, "manager");
        for (const i of [2, 1, 4, 3, 0, 5])
          if (g.cash > 200 && g.equipment[i] < (strategy === 0 ? 3 : 2))
            act(g, "upgrade", i);
        if (strategy === 2 || g.stage >= 3)
          for (const i of [0, 1]) {
            if (g.cash > 1200 && g.shops[i].level < (policy === 4 ? 4 : 2))
              act(g, "open", i);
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
    assert.equal(g.cash, g.today.opening + movement(g.today));
    if (awards && t % 60 === 1) {
      calendar(g, 86400000 * 10 + t * 1000);
      tasks(g).forEach((_, i) => act(g, "claim", i));
    }
    if ([300, 1800, 3600, 7200, 18000].includes(t)) {
      assert.deepEqual(load(JSON.stringify(g)), g);
      console.log(
        [
          g.reputation,
          t / 60,
          g.stage + 1,
          g.sold,
          g.cash,
          g.stars,
          g.failed,
          g.delivered,
          steps,
          g.profits - g.losses,
          g.wasted,
          g.arrears,
        ].join(" | "),
      );
    }
  }
  console.log("stages", times);
  g.stamp = 1000;
  for (let d = 1; d <= 30; d++) {
    const start = g.time;
    resume(g, 1000 + d * 86400000);
    assert.ok(g.time - start <= 120);
    for (let t = 0; t < 300; t++) {
      act(g, "review");
      if (policy === 1 && g.bins[2].length >= 6)
        for (let q = 0; q < 3; q++) act(g, "price", 3 * q + 1);
      if (!g.autoOrder) act(g, "autoOrder");
      if (g.cash > 4000 && t === 0) act(g, "partner");
      if (canExpand(g)) act(g, "expand");
      if (t % 60 === 0)
        for (let i = 0; i < 6; i++) if (g.wear[i] >= 65) act(g, "service", i);
      advance(g, 1);
    }
    g.stamp += 300000;
    assert.deepEqual(load(JSON.stringify(g)), g);
    if (d === 7 || d === 30)
      console.log(
        "day",
        d,
        g.stage + 1,
        g.partners,
        g.cash,
        g.arrears,
        g.wasted,
      );
  }
}
