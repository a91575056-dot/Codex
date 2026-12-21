import { chromium } from 'playwright'
import { existsSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { preview } from 'vite'
const server = await preview({ preview: { host: '127.0.0.1', port: 4181 } })
const errors = []
let browser
try {
  browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    args: ['--enable-unsafe-swiftshader'],
  })
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  p.setDefaultTimeout(45000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url())
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 400))
  })
  await p.addInitScript(() => {
    // Let the test advance the real frame loop one step at a time on software WebGL.
    const next = window.requestAnimationFrame.bind(window)
    let toRun = [],
      time = 1000
    performance.now = () => time
    window.requestAnimationFrame = (fn) => toRun.push(fn)
    window.frame = (ms = 500) =>
      new Promise((resolve) => {
        next(() => {
          time += ms
          const list = toRun
          toRun = []
          list.forEach((fn) => fn(time))
          next(resolve)
        })
      })
  })
  const tap = async (a, inMenu = false) =>
    p
      .locator((inMenu ? 'dialog ' : 'main ') + '[data-act="' + a + '"]:visible')
      .first()
      .tap()
  const choose = async (...list) => {
    for (const a of list) await tap(a, true)
  }
  const frame = async (t) => p.evaluate((ms) => window.frame(ms), t)
  const state = () =>
    p.evaluate(() => JSON.parse(JSON.parse(localStorage.getItem('miez-v6')).data).game)
  const scene = () => p.evaluate(() => JSON.parse(localStorage.getItem('miez-v6')))
  const folder = 'test-results/v6/'
  mkdirSync(folder, { recursive: true })
  const shot = async (name) => {
    const overflow = await p.evaluate(() =>
      Array.from(document.querySelectorAll('button'))
        .filter((b) => {
          const r = b.getBoundingClientRect()
          return (
            r.width > 0 &&
            (r.x < -0.5 ||
              r.right > innerWidth + 0.5 ||
              b.scrollWidth > b.clientWidth + 1 ||
              r.width < 43.9 ||
              r.height < 43.9)
          )
        })
        .map((b) => b.outerHTML.slice(0, 94)),
    )
    assert.deepEqual(overflow, [], name + ' · ' + overflow)
    await p.screenshot({ path: folder + name + '.jpg', quality: 92 })
    console.log('✓', name)
  }
  const resize = async (width, height) => {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(100)
    await frame(700)
  }
  await p.goto(server.resolvedUrls.local[0])
  await p.locator('#cta').waitFor()
  await frame(300)
  await shot('telefon')
 await tap('map');await choose('course')
 await frame(600);await frame(600)
 await shot('course')
 const gas=p.locator('[data-drive=gas]')
 const box=await gas.boundingBox()
 await p.mouse.move(box.x+20,box.y+20);await p.mouse.down()
 for(let i=0;i<5;i++)await frame(240)
 await p.mouse.up()
 console.log(await p.locator('#km').textContent())
 await shot('driving')
 await p.locator('[data-act=abort]').tap()
 await frame(500)
 assert.ok(await p.locator('#cta').isVisible())
 assert.deepEqual(errors,[])
}finally{await browser?.close();await server.close()}
