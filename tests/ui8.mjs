import { chromium } from "playwright";
import { existsSync, mkdirSync } from "node:fs";
import { preview } from "vite";
import assert from "node:assert/strict";
import { fresh } from "../src/v8/game.ts";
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
    await p.waitForFunction(() => window.profile8().calls > 0);
  };
  const get = () => p.evaluate(() => JSON.parse(localStorage["miez.empire.8"]));
  mkdirSync("screenshots/v8", { recursive: true });
  const shot = async (name) => {
    await p.waitForTimeout(300);
    console.log(name, await p.evaluate(() => window.profile8()));
    await p.screenshot({
      path: "screenshots/v8/" + name + ".jpg",
      quality: 91,
    });
  };
  await p.goto(url);
  await ready();
  await shot("01-workshop");
  if (!profile) {
    for (const i of [1, 2, 4, 3]) {
      await p.locator("main .pin").nth(i).tap();
      await p.waitForFunction(
        (i) =>
          document
            .querySelector("[data-id=work]")
            ?.textContent.includes(
              ["Aprov", "Frământă", "Coace", "Vinde", "Ambalează"][i],
            ),
        i,
      );
      await tap("work");
      console.log("station", i, (await get()).bins);
    }
    assert.equal((await get()).sold, 2);
    await p.reload();
    await ready();
    assert.equal((await get()).cash, 40);
  }
  for (let stage = 1; stage <= 4; stage++) {
    const g = {
      ...fresh(),
      stage,
      time: stage * 1400,
      modules: [0, 0, 6, 31, 63][stage],
      sold: stage * 750,
      stars: stage * 9,
      cash: stage * 8500,
      raw: 10,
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
    await p.addInitScript((g) => {
      localStorage["miez.empire.8"] = JSON.stringify({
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
      await p.locator("main .pin").nth(1).tap();
      await tap("machine");
      await tap("move");
      await p.locator("main .free").first().tap();
      assert.equal((await get()).slots[1], 5);
      await shot("layout");
    }
  }
  for (const id of [1, 2]) {
    await tap("map");
    await tap("visit:" + id);
    await p.waitForFunction(
      () => document.querySelectorAll("main .pin").length === 3,
    );
    await shot(id === 1 ? "zori" : "flora");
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
