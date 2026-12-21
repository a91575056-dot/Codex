import { chromium } from "playwright";
import { preview } from "vite";
import { existsSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { fresh } from "../src/v13/game.ts";
const server = await preview({ preview: { host: "127.0.0.1", port: 4195 } });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const g = fresh();
  Object.assign(g, {
    stage: 2,
    manager: true,
    staff: 31,
    trained: 31,
    paused: 31,
    cash: 500,
  });
  g.today.opening = 500;
  await p.addInitScript((g) => {
    localStorage["miez.tycoon.13"] ??= JSON.stringify({
      ...g,
      stamp: Date.now(),
    });
  }, g);
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForSelector("body[data-ready=yes]");
  const state = () =>
    p.evaluate(() => JSON.parse(localStorage["miez.tycoon.13"]));
  const click = (id) =>
    p.evaluate(
      (id) => document.querySelector('[data-id="' + id + '"]').click(),
      id,
    );
  await click("ledger");
  await click("credit");
  assert.equal((await state()).loan, 180);
  await click("pay");
  await click("price:0");
  await click("restock:2");
  await click("reserve:1");
  await click("plan:1");
  await click("dispatch");
  await p.locator('[data-id="dispatch"]').scrollIntoViewIfNeeded();
  mkdirSync("screenshots/v13", { recursive: true });
  await p.screenshot({ path: "screenshots/v13/manager.jpg", quality: 88 });
  await click("close");
  await p.reload();
  await p.waitForSelector("body[data-ready=yes]");
  const saved = await state();
  assert.deepEqual(
    [
      saved.loan,
      saved.prices[0],
      saved.minimum,
      saved.reserve,
      saved.plan,
      saved.dispatch,
    ],
    [0, 0, 2, 1, 1, false],
  );
  assert.deepEqual(errors, []);
  console.log("Ledger and manager settings persisted");
} finally {
  await browser.close();
  server.httpServer.close();
}
