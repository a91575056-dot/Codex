import { chromium } from "playwright";
import { existsSync, mkdirSync } from "node:fs";
import { preview } from "vite";
import assert from "node:assert/strict";
import { fresh } from "../src/v13/game.ts";
const server = await preview({ preview: { host: "127.0.0.1", port: 4185 } });
const profile = process.argv.includes("--profile");
const b = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e);
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  const url = server.resolvedUrls.local[0] + "?profile";
  const tap = (id) =>
    p
      .locator('[data-id="' + id + '"]')
      .first()
      .tap();
  const ready = async () => {
    await p.waitForSelector("body[data-ready=yes]");
    await p.waitForFunction(() => window.profile13().calls > 0);
  };
  const get = () =>
    p.evaluate(() => JSON.parse(localStorage["miez.tycoon.13"]));
  mkdirSync("screenshots/v13", { recursive: true });
  const shot = async (name) => {
    await p.waitForTimeout(750);
    console.log(name, await p.evaluate(() => window.profile13()));
    await p.screenshot({
      path: "screenshots/v13/" + name + ".jpg",
      quality: 91,
    });
  };
  p.setDefaultTimeout(65000);
  const session = await p.context().newCDPSession(p);
  const finger = async (type, x = 0, y = 0) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    });
  async function drag(source, to) {
    const r = await source.boundingBox(),
      x = r.x + r.width / 2,
      y = r.y + r.height / 2;
    await finger("touchStart", x, y);
    await finger("touchMove", x + 20, y - 24);
    const d = await to.boundingBox();
    await finger("touchMove", d.x + d.width / 2, d.y + d.height / 2);
    await finger("touchEnd");
  }
  // This regression exercises the full dashboard. The real first-use flow has its own test.
  await p.addInitScript(() => {
    localStorage.setItem("miez.guide.first-sale", "off");
  });
  await p.goto(url);
  await ready();
  await shot("01-workshop");
  if (!profile) {
    for (const i of [1, 2, 4, 3]) {
      if (i !== 1)
        await p.waitForFunction(
          (i) =>
            JSON.parse(localStorage["miez.tycoon.13"]).bins[
              i === 2 ? 0 : i === 4 ? 1 : 2
            ].length,
          i,
        );
      if (i === 1)
        await drag(p.locator(".belt button").first(), p.locator(".pin").nth(1));
      else await p.locator("main .pin").nth(i).tap();
      await p.waitForFunction(
        (i) => JSON.parse(localStorage["miez.tycoon.13"]).jobs[i] > 0,
        i,
      );
      console.log("station", i, (await get()).bins);
    }
    assert.ok((await get()).sold >= 2);
    await shot("first-sale");
    await tap("ledger");
    await shot("ledger");
    await tap("price:0");
    await tap("close");
    await tap("journal");
    await shot("journal");
    await tap("claim:36");
    assert.equal((await get()).xp, 20);
    await tap("close");
    const sold = (await get()).sold;
    await p.reload();
    await ready();
    assert.ok((await get()).sold >= sold);
    assert.equal((await get()).claimed[36], 1);
  }
  for (let stage = 1; stage <= 4; stage++) {
    const g = {
      ...fresh(),
      stage,
      time: stage * 1800,
      galas: stage === 4 ? 3 : 0,
      medals: [15, 16, 17],
      line: [0, 1, 1].map((want) => ({
        want,
        kind: 1,
        budget: 11,
        arrival: stage * 1800,
        expires: stage * 1800 + 65,
        vip: false,
      })),
      bins: [
        [1, 1],
        [0, 0],
        [0, 1],
      ],
      modules: [0, 0, 6, 31, 63][stage],
      sold: stage * 750,
      stars: stage * 12,
      cash: stage * 8500,
      raw: 10,
      shelf: [900, 95, 140, 220].map((life, i) =>
        Array(i ? 2 : 10).fill((stage * 1800 + life) * 10 + 2),
      ),
      staff: [0, 0, 6, 31, 63][stage],
      trained: [0, 0, 6, 31, 63][stage],
      equipment: Array(6).fill(stage - 1),
      manager: stage >= 3,
      delivered: 50,
    };
    g.shops.forEach((s, i) => {
      if (stage >= 2 + i)
        Object.assign(s, { stock: 6, level: stage - i - 1, barista: true });
    });
    if (stage === 4) {
      g.partners = 1;
      g.outlets = [
        { ...g.shops[0], level: 1, barista: false, stock: 4, ready: 1 },
      ];
    }
    await p.addInitScript((g) => {
      localStorage["miez.tycoon.13"] = JSON.stringify({
        ...g,
        stamp: Date.now(),
      });
    }, g);
    await p.reload();
    await ready();
    assert.equal((await get()).stage, stage);
    await shot(
      ["", "02-bakery", "03-premium", "04-factory", "05-franchise"][stage],
    );
    if (stage === 1 && !profile) {
      await drag(p.locator(".pin").nth(1), p.locator(".free").first());
      await p.waitForFunction(
        () => JSON.parse(localStorage["miez.tycoon.13"]).slots[1] === 5,
      );
      assert.equal((await get()).slots[1], 5);
      await shot("layout");
      await tap("grow");
      await shot("growth");
      await tap("catalog");
      await shot("catalog");
      await tap("sku:2");
      await tap("spin:1");
      await shot("preview");
      await tap("decor");
      await tap("wall:1");
      await tap("grow");
      await tap("team");
      await shot("team");
      await tap("close");
      await tap("trade");
      await tap("mill:2");
      assert.equal((await get()).mill, 2);
      await tap("grow");
      await tap("paint:2");
      assert.equal((await get()).paint, 2);
      await shot("finish");
    }
  }
  for (const id of [3, 1, 2]) {
    await tap("map");
    if (id === 3) await shot("district");
    await tap("visit:" + id);
    await p.waitForFunction(
      () => document.querySelectorAll("main .pin").length === 3,
    );
    await shot(id === 3 ? "outlet" : id === 1 ? "zori" : "flora");
    if (id === 3) {
      await tap("grow");
      await tap("employ:2");
      assert.ok((await get()).outlets[0].barista);
    }
    if (!profile) {
      await p.locator("main .pin").nth(1).tap();
      await tap("machine");
      await tap("close");
    }
  }
  if (!profile) {
    await tap("settings");
    await tap("lang");
    await tap("close");
    await p.setViewportSize({ width: 320, height: 640 });
    await shot("english");
    await tap("settings");
    await tap("film");
    await shot("cinema");
    await p.touchscreen.tap(145, 250);
    await tap("map");
    await tap("visit:0");
    await p.setViewportSize({ width: 1024, height: 768 });
    await shot("tablet");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
  server.httpServer.close();
}
