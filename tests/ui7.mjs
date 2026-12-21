import { chromium } from "playwright";
import { existsSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { preview } from "vite";
import { fresh } from "../src/v7/game.ts";
const server = await preview({ preview: { host: "127.0.0.1", port: 4181 } });
let b;
try {
  b = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
    args: ["--enable-unsafe-swiftshader"],
  });
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (id) =>
    p
      .locator('[data-id="' + id + '"]')
      .first()
      .tap();
  mkdirSync("screenshots/v7", { recursive: true });
  const shot = async (name) => {
    await p.screenshot({
      path: "screenshots/v7/" + name + ".jpg",
      quality: 90,
    });
    console.log(name);
  };
  const ready = () => p.waitForSelector("body[data-ready=yes]");
  await p.goto(server.resolvedUrls.local[0]);
  await ready();
  await shot("start");
  await click("work");
  await click("work");
  await click("work");
  await click("tree");
  await shot("tree");
  await click("buy0");
  await p.reload();
  await ready();
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage["miez.atelier.7"]).owned),
    1,
  );
  await p.addInitScript(
    (g) => {
      localStorage["miez.atelier.7"] = JSON.stringify({
        ...g,
        stamp: Date.now() - 60000,
      });
    },
    { ...fresh(), cash: 500, xp: 480, owned: 2047, taught: 3 },
  );
  await p.reload();
  await ready();
  await p.waitForTimeout(2700);
  await shot("staff");
  await click("deal");
  await click("contract");
  await click("map");
  await click("route");
  await shot("network");
  await click("close");
  await click("settings");
  await click("lang");
  await click("close");
  await p.setViewportSize({ width: 320, height: 630 });
  await shot("english");
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await click("settings");
  await click("film");
  await shot("cinema");
  await p.touchscreen.tap(140, 300);
  await p.setViewportSize({ width: 1024, height: 768 });
  await shot("tablet");
  assert.deepEqual(errors, []);
} finally {
  await b?.close();
  server.httpServer.close();
}
