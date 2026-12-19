import { createServer } from 'vite'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
const server = await createServer({
  cacheDir: 'node_modules/.vite-profile',
  server: { host: '127.0.0.1', port: 5196, hmr: false },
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
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
  const url = server.resolvedUrls.local[0]
  await page.route(url, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas></canvas>',
    }),
  )
  await page.goto(url)
  console.log('Chromium', browser.version())
  await page.evaluate(async () => {
    const { World } = await import('/src/v4/world.ts'),
      { Session } = await import('/src/v4/session.ts')
    const w = new World(document.querySelector('canvas'))
    await w.load()
    const sim = Session.load(null, w.nav),
      r = w.renderer
    w.draw(sim, 1, 0)
    const gl = r.getContext()
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    window.gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    window.measure = async (low, outdoor) => {
      w.setProfile(low)
      sim.player.x = outdoor ? 2.55 : 0.35
      sim.player.z = outdoor ? 6.42 : -0.08
      sim.g.time = 25
      const pixel = new Uint8Array(4)
      const times = []
      for (let i = -2; i < 8; i++) {
        await new Promise(requestAnimationFrame)
        const t = performance.now()
        sim.advance(1 / (low ? 30 : 60))
        w.draw(sim, i < 0 ? 1 : 1 / 60, 1 / 60)
        // Serialise GPU work explicitly. This is a rendering diagnostic,
        // not an estimate of presentation cadence on a phone.
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
        if (i >= 0) times.push(performance.now() - t)
      }
      const { calls, triangles } = r.info.render
      const sorted = times.slice().sort((a, b) => a - b)
      return {
        low,
        outdoor,
        width: r.domElement.width,
        height: r.domElement.height,
        calls,
        triangles,
        ...r.info.memory,
        ms: Math.round((sorted[3] + sorted[4]) / 2),
        fps: +(8000 / times.reduce((a, b) => a + b, 0)).toFixed(2),
        samples: times.map(Math.round),
      }
    }
  })
  console.log(await page.evaluate(() => window.gpu))
  for (const [width, height, low, outdoor] of [
    [390, 844, false, false],
    [390, 844, true, false],
    [390, 844, false, true],
    [390, 844, true, true],
    [1280, 820, false, false],
    [1280, 820, true, false],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => dispatchEvent(new Event('resize')))
    console.log(JSON.stringify(await page.evaluate(([l, o]) => window.measure(l, o), [low, outdoor])))
  }
} finally {
  await browser?.close()
  await server.close()
}
