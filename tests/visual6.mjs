import { createServer } from 'vite'
import { chromium } from 'playwright'
import { existsSync, mkdirSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const server = await createServer({
  cacheDir: 'node_modules/.vite-visual',
  server: { host: '127.0.0.1', port: 5197, hmr: false },
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    args: ['--enable-unsafe-swiftshader'],
  })
  const p = await browser.newPage({
    viewport: { width: 940, height: 620 },
    isMobile: true,
    hasTouch: true,
  })
  const url = server.resolvedUrls.local[0]
  await p.route(url, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><canvas style="display:block;width:100vw;height:100vh"></canvas></body>',
    }),
  )
  await p.goto(url)
  await p.evaluate(async () => {
    const { World } = await import('/src/v6/world.ts')
    const { Session } = await import('/src/v6/session.ts')
    const w = new World(document.querySelector('canvas'))
    await w.load()
    const s = Session.load(null, w.nav)
    window.place = ([x, z, t, yaw, zoom, pitch]) => {
      Object.assign(s.player, { x, z })
      s.g.time = t
      w.draw(s, 1, 0.1)
      Object.assign(w, { yaw, zoom, pitch })
      w.draw(s, 1, 0.2)
      const { calls, triangles } = w.renderer.info.render
      return { calls, triangles }
    }
    window.track = () => {
      const trace = []
      for (let i = 0; i <= 8; i++) {
        Object.assign(s.player, { x: 4 - i * 0.25, z: 6 })
        s.g.time = 24 + i * 0.1
        if (!i) w.draw(s, 1, 0.05)
        Object.assign(w, { yaw: 1.36, zoom: 0.93, pitch: 0.54 })
        w.draw(s, 1, 0.1)
        const p = w.focus.clone().set(6.784, 3.4, 7.283)
        let planes = 0
        w.scene.traverseVisible((o) => {
          if (o.material?.clippingPlanes?.length) planes++
        })
        trace.push([w.project(p), planes, w.viewFrustum.containsPoint(p)])
      }
      return trace
    }
    window.still = () => {
      const gl = w.renderer.getContext()
      function read() {
        w.draw(s, 0, 0)
        const pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4)
        gl.readPixels(
          0,
          0,
          gl.drawingBufferWidth,
          gl.drawingBufferHeight,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          pixels,
        )
        return pixels
      }
      const a = read(),
        b = read()
      let changed = 0
      for (let i = 0; i < a.length; i += 4)
        if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) changed++
      return {
        changed,
        pixels: a.length / 4,
        error: gl.getError(),
        samples: gl.getParameter(gl.SAMPLES),
      }
    }
  })
  const track = await p.evaluate(() => window.track())
  console.log('Camera', track)
  for (const [point, planes, inside] of track) {
    assert.ok(inside && point.x > 0 && point.x < 940 && point.y > 0 && point.y < 620)
    assert.equal(planes, 0)
  }
  mkdirSync('test-results/visual6', { recursive: true })
  for (const [label, pose] of Object.entries({
    east: [36.5, 6, 24, 0.16, 1, 0.4],
    flora: [36.5, 0, 24, -0.24, 1, 0.45],
    depot: [52, 0, 24, 0.12, 1, 0.42],
    far: [1.5, 15.5, 23, 0.12, 0.84, 0.37],
    street: [3, 6.52, 25, 0.15, 1, 0.405],
    shop: [0.35, -0.08, 2, 0.3, 1, 0.535],
    lights: [3, 6.65, 124, -2.55, 1, 0.41],
    face: [0.35, -0.08, 27, 0.06, 2.63, 0.275],
  })) {
    console.log(label, await p.evaluate((state) => window.place(state), pose))
    await p.screenshot({
      path: 'test-results/visual6/f-' + label + '.jpg',
      quality: 90,
      timeout: 60000,
    })
    if (['shop', 'lights'].includes(label)) {
      const result = await p.evaluate(() => window.still())
      console.log(label, result)
      assert.equal(result.error, 0)
      assert.equal(result.changed, 0)
    }
  }
} finally {
  await browser?.close()
  await server.close()
}
