import { createServer } from 'vite'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
const server = await createServer({ server: { host: '127.0.0.1', port: 5196, hmr: false } })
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
    const { World } = await import('/src/v3/world.ts'),
      { Session } = await import('/src/v3/session.ts')
    const w = new World(document.querySelector('canvas'))
    await w.load()
    const sim = Session.load(null, w.nav),
      r = w.renderer
    w.draw(sim, 1, 0)
    window.measure = (low, outdoor) => {
      w.setProfile(low)
      if (outdoor) {
        sim.player.x = 3
        sim.player.z = 6.5
      }
      w.draw(sim, 1, 0)
      const { calls, triangles } = r.info.render
      return {
        low,
        outdoor,
        width: r.domElement.width,
        height: r.domElement.height,
        calls,
        triangles,
        ...r.info.memory,
      }
    }
  })
  const results = [await page.evaluate(() => window.measure(false, false))]
  await page.setViewportSize({ width: 1280, height: 820 })
  await page.evaluate(() => dispatchEvent(new Event('resize')))
  for (const [low, out] of [
    [false, false],
    [true, false],
    [false, true],
  ]) {
    results.push(await page.evaluate(([l, o]) => window.measure(l, o), [low, out]))
  }
  console.table(results)
} finally {
  await browser?.close()
  await server.close()
}
