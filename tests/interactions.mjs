import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { preview } from 'vite'
const server = await preview({ preview: { host: '127.0.0.1', port: 4189 } })
const path =
  process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const errors = []
try {
  for (const fallback of [false, true]) {
    const browser = await chromium.launch({
      executablePath: path,
      args: [fallback ? '--disable-webgl' : '--enable-unsafe-swiftshader'],
    })
    try {
      const p = await browser.newPage({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        hasTouch: true,
        isMobile: true,
      })
      p.setDefaultTimeout(7000)
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('requestfailed', (r) => errors.push(r.url()))
      await p.addInitScript(() => {
        // Count actual redraws of the visible effects layer, including slow frames.
        const clear = CanvasRenderingContext2D.prototype.clearRect
        window.draws = []
        CanvasRenderingContext2D.prototype.clearRect = function (...rect) {
          if (this.canvas.id === 'effects') window.draws.push(performance.now())
          return clear.apply(this, rect)
        }
      })
      await p.goto(server.resolvedUrls.local[0])
      const ready = () => p.locator('#stage:not([data-activity])').waitFor()
      const tap = async (selector) => {
        await p.locator(selector).tap()
      }
      const act = async (id) => {
        await tap('[data-do="' + id + '"]:visible >> nth=-1')
        await ready()
      }
      const game = () => p.evaluate(() => JSON.parse(localStorage.getItem('franciza-v1')).game)
      const shot = async (name) => {
        if (!fallback) await p.screenshot({ path: 'screenshots/' + name + '.jpg', quality: 90 })
      }
      await p.locator('#loading').waitFor({ state: 'detached' })
      await p.locator('.ordering').waitFor()
      const backend = await p.locator('#scene').getAttribute('data-backend')
      if (fallback) assert.equal(backend, 'canvas')
      assert.ok(await p.locator('#scene').evaluate((c) => c.width > 500))
      await tap('[data-do=chef]')
      assert.match(await p.innerText('article'), /Brutarul/)
      await act('close')
      await tap('[data-do=customer]')
      assert.match(await p.innerText('article'), /O pâine/)
      await act('close')
      await p.waitForTimeout(380)
      await p.evaluate(() => (window.draws = []))
      const before = await p.locator('[data-do=chef]').boundingBox()
      await tap('.spot.mix')
      assert.equal((await game()).cash, 19)
      assert.ok(await p.locator('.key.mix').isDisabled())
      await p.waitForTimeout(535)
      await shot('09-framantare')
      await ready()
      const after = await p.locator('[data-do=chef]').boundingBox()
      assert.ok(after.x < before.x)
      await tap('.batch.raw')
      assert.match(await p.innerText('article'), /În stoc · 1/)
      await tap('article [data-do=bake]')
      await p.waitForTimeout(550)
      await shot('10-coacere')
      await ready()
      await tap('.batch.ready')
      assert.match(await p.innerText('article'), /Pâine proaspătă/)
      await act('close')
      await tap('[data-do=customer]')
      await p.waitForTimeout(600)
      await shot('11-vanzare')
      await ready()
      assert.equal((await game()).cash, 24)
      await p.emulateMedia({ reducedMotion: 'reduce' })
      for (const id of ['loaf', 'mix', 'bake', 'sell', 'assign']) await act(id)
      await tap('[data-do=mira]')
      assert.match(await p.innerText('article'), /Ucenică/)
      await tap('article [data-do=wait]')
      await ready()
      assert.equal((await game()).dough, 1)
      await p.emulateMedia({ reducedMotion: 'no-preference' })
      await p.setViewportSize({ width: 820, height: 1180 })
      await act('wait')
      assert.equal((await game()).bread, 1)
      await p.setViewportSize({ width: 390, height: 844 })
      await p.waitForTimeout(650)
      await p.evaluate(() => (window.draws = []))
      for (const id of ['sell', 'wait', 'sell', 'wait', 'sell']) await act(id)
      const stats = await p.evaluate(() => {
        const a = window.draws
        const diff = a
          .slice(1)
          .map((t, i) => t - a[i])
          .sort((a, b) => a - b)
        return {
          frames: a.length,
          durationMs: Math.round(a.at(-1) - a[0]),
          fps: Math.round(((a.length - 1) * 10000) / (a.at(-1) - a[0])) / 10,
          p95ms: Math.round(diff[Math.floor(0.95 * diff.length)] * 10) / 10,
        }
      })
      assert.equal((await game()).best[3], 16)
      assert.ok(stats.frames > 10)
      console.log(backend, stats)
    } finally {
      await browser.close()
    }
  }
  assert.deepEqual(errors, [])
} finally {
  server.httpServer.close()
}
