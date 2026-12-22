import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { fresh } from "../src/v13/game.ts";
const server = await preview({ preview: { host: "127.0.0.1", port: 4197 } });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(20000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const url = server.resolvedUrls.local[0];
  const startBy = async (name) => {
    const b = p.getByRole("button", { name, exact: true });
    await b.waitFor();
    await b.tap();
    console.log("Tapped:", name);
  };
  const state = () =>
    p.evaluate(() => JSON.parse(localStorage["miez.tycoon.13"]));
  const ready = () => p.waitForSelector("body[data-ready=yes]");
  await p.goto(url);
  await ready();
  const pane = p.getByRole("region", {
    name: "Prima vânzare ghidată",
    exact: true,
  });
  await pane.waitFor();
  const box = await pane.boundingBox();
  assert.ok(box.x >= 0 && box.y + box.height <= 844);
  if (process.env.MIEZ_GUIDE_CAPTURE_DIR)
    await p.screenshot({
      path: process.env.MIEZ_GUIDE_CAPTURE_DIR + "/MIEZ-prima-tura.png",
    });
  await startBy("Frământă aluatul");
  await p.waitForFunction(
    () => JSON.parse(localStorage["miez.tycoon.13"]).jobs[1] > 0,
  );
  await p.waitForSelector(".production-rail [data-running=true]");
  await p.waitForTimeout(330);
  await p.screenshot({path: "/tmp/MIEZ-01-faina-al​​uat.png".replaceAll("​","")});
  await p.reload();
  await ready();
  console.log("Reload:", (await state()).sold);
  await startBy("Pornește cuptorul");
  await p.waitForSelector(".production-rail > :nth-child(3)[data-running=true]");
  await p.waitForTimeout(700);
  await p.screenshot({path: "/tmp/MIEZ-02-cuptor.png"});

  await startBy("Ambalează pâinea");
  await startBy("Servește clientul");
  await p.getByRole("heading", { name: "Ai vândut prima pâine" }).waitFor();
  await p.waitForTimeout(380);
  await p.screenshot({path: "/tmp/MIEZ-03-vanzare.png"});

  const sold = (await state()).sold;
  assert.ok(sold >= 1);
  await startBy("Continuă jocul");
  await startBy("Deschide meniul");
  await p.getByRole("heading", { name: "Meniul jocului" }).waitFor();
  const menuRows = await p.locator(".menu-hub button").evaluateAll((buttons) =>
    buttons.map((el) => {
      const b = el.getBoundingClientRect();
      return { top: b.top, bottom: b.bottom };
    }),
  );
  assert.ok(
    menuRows.every((r, i) => i === 0 || r.top >= menuRows[i - 1].bottom),
  );
  if (process.env.MIEZ_GUIDE_CAPTURE_DIR)
    await p.screenshot({
      path: process.env.MIEZ_GUIDE_CAPTURE_DIR + "/MIEZ-meniu-clar.png",
    });
  await p.getByRole("button", { name: /Bani și prețuri/ }).tap();
  await p.locator('dialog[data-page="ledger"]').waitFor();
  await p.reload();
  await ready();
  assert.equal((await state()).sold, sold);
  assert.equal(await p.locator(".start-card").count(), 0);
  const vet = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await vet.addInitScript((g) => {
    if (!localStorage["miez.tycoon.13"])
      localStorage["miez.tycoon.13"] = JSON.stringify({
        ...g,
        stamp: Date.now(),
        stage: 1,
        sold: 11,
        cash: 480,
      });
  }, fresh());
  await vet.goto(url);
  await vet.waitForSelector("body[data-ready=yes]");
  assert.equal(await vet.locator(".start-card").count(), 0);
  assert.equal(
    await vet.evaluate(() => JSON.parse(localStorage["miez.tycoon.13"]).sold),
    11,
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS: new iPhone-sized UI, four real operations, mid-guide reload, named menu, and returning player save.",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
