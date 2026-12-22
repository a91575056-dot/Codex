import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { fresh } from "../src/v13/game.ts";

const server = await preview({ preview: { host: "127.0.0.1", port: 4194 } });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  await p.addInitScript((g) => {
    if (!localStorage["miez.tycoon.13"])
      localStorage["miez.tycoon.13"] = JSON.stringify({
        ...g,
        stamp: Date.now(),
        stage: 1,
        cash: 1234,
        sold: 8,
        staff: 14,
        trained: 14,
      });
  }, fresh());
  await p.goto(server.resolvedUrls.local[0] + "?profile");
  await p.waitForSelector("body[data-ready=yes]");
  await p.waitForFunction(() => window.profile13().calls > 20);
  const read = () =>
    p.evaluate(() => JSON.parse(localStorage["miez.tycoon.13"]));
  assert.equal((await read()).staff, 14);
  assert.equal((await read()).sold, 8);
  assert.equal((await read()).cash, 1234);
  const tap = (id) =>
    p
      .locator('[data-id="' + id + '"]')
      .first()
      .tap();
  if (process.env.MIEZ_CAST_CAPTURE_DIR)
    await p.screenshot({
      path: process.env.MIEZ_CAST_CAPTURE_DIR + "/MIEZ-echipa-atelier.png",
    });
  await tap("settings");
  await tap("portrait");
  assert.equal(await p.locator("dialog").evaluate((el) => el.open), false);
  if (process.env.MIEZ_CAST_CAPTURE_DIR) {
    await p.waitForTimeout(1250);
    await p.screenshot({
      path: process.env.MIEZ_CAST_CAPTURE_DIR + "/MIEZ-brutar-prim-plan.png",
    });
  }
  await tap("settings");
  assert.match(
    await p.locator('[data-id="portrait"]').textContent(),
    /Înapoi la camera/,
  );
  await tap("portrait");
  await p.reload();
  await p.waitForSelector("body[data-ready=yes]");
  assert.equal((await read()).staff, 14);
  assert.equal((await read()).sold, 8);
  assert.equal((await read()).cash, 1234);
  assert.deepEqual(errs, []);
  console.log(
    "Distinct studio cast, portrait camera, and unchanged existing save after reload passed.",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
