// Use the same physical camera in both renderers. Expose references only on this local Vite test server.
import { createServer } from "vite";
import { chromium } from "playwright";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
const server = await createServer({
  server: { host: "127.0.0.1", hmr: false, port: 5194 },
  plugins: [
    {
      name: "measure-view",
      enforce: "pre",
      transform(code, path) {
        if (/\/src\/v(?:11|12)\/world\.ts$/.test(path))
          return code.replace(
            "await rebuild();",
            "await rebuild(); Object.assign(window,{rig:{scene,camera,renderer}});",
          );
      },
    },
  ],
});
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: ["--enable-unsafe-swiftshader"],
});
try {
  await server.listen();
  const url = server.resolvedUrls.local[0],
    frames = [];
  for (const version of [11, 12]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    await page.route(url, (r) =>
      r.fulfill({
        contentType: "text/html",
        body: '<body style="margin:0"><main></main><canvas style="width:100vw;height:100vh"></canvas>',
      }),
    );
    await page.goto(url);
    await page.evaluate(async (v) => {
      const { world } = await import("/src/v" + v + "/world.ts");
      const { fresh } = await import("/src/v" + v + "/game.ts");
      const g = fresh();
      const w = await world(
        g,
        () => {},
        () => {},
      );
      window.phase = async (stage) => {
        Object.assign(g, {
          stage,
          modules: [0, 2, 15, 31, 63, 63][stage],
          staff: [0, 2, 6, 31, 63, 63][stage],
          trained: [0, 2, 6, 31, 63, 63][stage],
        });
        if (stage === 5) {
          g.stage = 4;
          g.shops[1].level = 2;
          g.shops[1].barista = true;
        }
        await w.rebuild(stage === 5 ? 2 : 0);
      };
      window.measure = () => {
        const { scene, camera, renderer } = window.rig;
        camera.position.set(4.4, 13.6, 19.5);
        camera.lookAt(0, 0.8, 0);
        renderer.setPixelRatio(1);
        renderer.setSize(390, 844, false);
        renderer.render(scene, camera);
        const { calls, triangles } = renderer.info.render;
        return { calls, triangles, matrix: camera.matrixWorld.toArray() };
      };
    }, version);
    for (const stage of [0, 1, 2, 3, 4, 5]) {
      await page.evaluate((n) => window.phase(n), stage);
      await page.waitForTimeout(800);
      const { calls, triangles, matrix } = await page.evaluate(() =>
        window.measure(),
      );
      if (version === 11) frames.push(matrix);
      else assert.deepEqual(frames[stage], matrix);
      console.log(version, stage + 1, calls, triangles);
    }
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
