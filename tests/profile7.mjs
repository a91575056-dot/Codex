import { createServer } from "vite";
import { chromium } from "playwright";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: ["--enable-unsafe-swiftshader"],
});
try {
  let matrix;
  for (const v of [5, 6, 7]) {
    const server = await createServer({
      publicDir: "public/v" + Math.min(v, 6),
      server: { host: "127.0.0.1", port: 5197, hmr: false },
    });
    try {
      await server.listen();
      const p = await browser.newPage({
        viewport: { width: 940, height: 620 },
      });
      const url = server.resolvedUrls.local[0];
      await p.route(url, (r) =>
        r.fulfill({
          contentType: "text/html",
          body: '<body style="margin:0"><canvas style="display:block;width:100vw;height:100vh"></canvas>',
        }),
      );
      await p.goto(url);
      const data = await p.evaluate(
        async ({ v, matrix }) => {
          const c = document.querySelector("canvas");
          if (v === 7) {
            const { atelier } = await import("/src/v7/view.ts");
            const { fresh } = await import("/src/v7/game.ts");
            const view = await atelier(c, fresh());
            return view.profile(matrix);
          }
          const { World } = await import("/src/v" + v + "/world.ts");
          const { Session } = await import("/src/v" + v + "/session.ts");
          const w = new World(c);
          await w.load();
          const s = Session.load(null, w.nav);
          Object.assign(s.player, { x: 0.35, z: -0.08 });
          s.g.time = 2;
          w.draw(s, 1, 0.1);
          Object.assign(w, { yaw: 0.3, zoom: 1, pitch: 0.535 });
          w.draw(s, 1, 0.2);
          const { calls, triangles } = w.renderer.info.render;
          return {
            calls,
            triangles,
            matrix: w.camera.matrixWorld.toArray(),
            width: c.width,
            height: c.height,
          };
        },
        { v, matrix },
      );
      matrix ??= data.matrix;
      assert.deepEqual(
        data.matrix.map((x) => x.toFixed(4)),
        matrix.map((x) => x.toFixed(4)),
      );
      console.log(v, data.calls, data.triangles, data.width, data.height);
      await p.close();
    } finally {
      await server.close();
    }
  }
} finally {
  await browser.close();
}
