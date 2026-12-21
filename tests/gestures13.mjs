import { chromium } from "playwright";
import { existsSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { preview } from "vite";
import { fresh } from "../src/v13/game.ts";
const server = await preview({ preview: { host: "127.0.0.1", port: 4189 } });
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
  p.setDefaultTimeout(65000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const c = await p.context().newCDPSession(p);
  const touch = (type, ...touchPoints) =>
    c.send("Input.dispatchTouchEvent", { type, touchPoints });
  await p.addInitScript((g) => {
    localStorage["miez.tycoon.10"] = "untouched";
    if (!localStorage["miez.tycoon.13"])
      localStorage["miez.tycoon.13"] = JSON.stringify({
        ...g,
        stage: 1,
        sold: 12,
        cash: 250,
        stamp: Date.now(),
      });
  }, fresh());
  await p.goto(server.resolvedUrls.local[0]);
  const ready = async () => {
    await p.waitForSelector("body[data-ready=yes]");
    await p.waitForTimeout(1400);
  };
  await ready();
  const pin = p.locator(".pin").nth(1);
  const r = await pin.boundingBox();
  await touch("touchStart", { x: r.x + 19, y: r.y + 19 });
  await touch("touchMove", { x: r.x + 41, y: r.y + 44 });
  await p.waitForSelector("main .free");
  await touch("touchMove", { x: 60, y: 440 });
  await touch("touchEnd");
  const read = () =>
    p.evaluate(() => JSON.parse(localStorage["miez.tycoon.13"]).positions[1]);
  await p.waitForTimeout(700);
  const pos = await read();
  console.log(
    "layout",
    await p.evaluate(() => JSON.parse(localStorage["miez.tycoon.13"]).slots),
    await p.locator("aside").textContent(),
  );
  console.log("free placement", pos);
  assert.ok(pos);
  await p.reload();
  await ready();
  assert.equal(await read(), pos);
  assert.equal(
    await p.evaluate(() => localStorage["miez.tycoon.10"]),
    "untouched",
  );
  const prev = await pin.boundingBox();
  await touch(
    "touchStart",
    { id: 1, x: 146, y: 428 },
    { id: 2, x: 230, y: 428 },
  );
  await touch("touchMove", { id: 1, x: 95, y: 405 }, { id: 2, x: 280, y: 405 });
  await touch("touchEnd");
  await p.waitForTimeout(1800);
  assert.notDeepEqual(await pin.boundingBox(), prev);
  assert.equal(await read(), pos);
  assert.deepEqual(errors, []);
  console.log("pinch + reload OK");
} finally {
  await b.close();
  server.httpServer.close();
}
