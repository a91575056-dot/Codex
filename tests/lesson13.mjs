import { chromium } from "playwright";
import { existsSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { preview } from "vite";
import { fresh } from "../src/v13/game.ts";
const server = await preview({ preview: { host: "127.0.0.1", port: 4187 } });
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
  const tap = (id) =>
    p
      .locator('[data-id="' + id + '"]')
      .first()
      .tap();
  const saved = () =>
    p.evaluate(() => JSON.parse(localStorage["miez.tycoon.13"]));
  const pin = async () => {
    await tap("posts");
    await tap("go:1");
    await p.waitForSelector("[data-id=machine]:enabled");
  };
  mkdirSync("screenshots/v13", { recursive: true });
  const shot = async (name) => {
    await p.screenshot({
      path: "screenshots/v13/" + name + ".jpg",
      quality: 90,
    });
    console.log(name);
  };
  await p.addInitScript(
    (g) => {
      localStorage["miez.tycoon.13"] = JSON.stringify({
        ...g,
        stamp: Date.now(),
      });
    },
    { ...fresh(), cash: 440, profits: 40, sold: 8 },
  );
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForSelector("body[data-ready=yes]");
  await tap("grow");
  await tap("expand");
  assert.equal((await saved()).stage, 1);
  await pin();
  await tap("machine");
  await shot("pre-mixer");
  await tap("install:1");
  assert.equal((await saved()).modules, 2);
  await pin();
  await tap("machine");
  await shot("installation");
  await tap("hire:1");
  assert.equal((await saved()).staff, 2);
  await pin();
  await tap("work");
  assert.equal((await saved()).trained, 2);
  await p.waitForFunction(
    () => JSON.parse(localStorage["miez.tycoon.13"]).skill[1] > 0,
  );
  await shot("lesson");
  const position = () => p.locator(".pin").first().boundingBox();
  const before = await position();
  await p.mouse.move(180, 510);
  await p.mouse.down();
  await p.mouse.move(58, 565, { steps: 6 });
  await p.mouse.up();
  await p.waitForTimeout(700);
  assert.notDeepEqual(await position(), before);
  await shot("orbit");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
  server.httpServer.close();
}
