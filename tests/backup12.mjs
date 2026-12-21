import { chromium } from "playwright";
import { preview } from "vite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { fresh, readBackup } from "../src/v12/game.ts";
const server = await preview({ preview: { host: "127.0.0.1", port: 4192 } });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 360, height: 720 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(60000);
  await p.addInitScript((g) => {
    if (!localStorage["miez.tycoon.12"])
      localStorage["miez.tycoon.12"] = JSON.stringify({
        ...g,
        stamp: Date.now(),
        stage: 1,
        cash: 480,
        sold: 8,
      });
  }, fresh());
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForSelector("body[data-ready=yes]");
  const click = (id) =>
    p.evaluate(
      (id) => document.querySelector('[data-id="' + id + '"]').click(),
      id,
    );
  await click("settings");
  const event = p.waitForEvent("download");
  await click("export");
  const file = await (await event).path();
  const state = readBackup(await readFile(file, "utf8"), Date.now());
  assert.equal(state.cash, 480);
  await click("close");
  await click("grow");
  await click("catalog");
  await click("install:1");
  const get = () =>
    p.evaluate(() => JSON.parse(localStorage["miez.tycoon.12"]));
  assert.equal((await get()).cash, 345);
  assert.equal((await get()).modules, 2);
  await click("settings");
  p.on("dialog", (d) => d.accept());
  const choose = p.waitForEvent("filechooser");
  await click("import");
  const wait = p.waitForEvent("load");
  await (await choose).setFiles(file);
  await wait;
  assert.equal((await get()).cash, 480);
  assert.equal((await get()).modules, 0);
  assert.deepEqual(errors, []);
  console.log("Export, mixer purchase, file import and reload passed");
} finally {
  await browser.close();
  server.httpServer.close();
}
