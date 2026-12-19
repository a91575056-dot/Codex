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
    p.evaluate(() => JSON.parse(JSON.parse(localStorage.getItem('miez-v3')).data).game)
  const scene = () => p.evaluate(() => JSON.parse(localStorage.getItem('miez-v3')))
  const folder = 'test-results/miez/'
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
  await tap('mix')
  assert.equal(await p.locator('#heading').textContent(), 'Plan de lucru')
  await choose('close')
  await tap('atelier')
  assert.equal(await p.locator('dialog section').count(), 6)
  await shot('retete')
  await choose('close')
  await tap('next')
  await frame(1600)
  assert.equal((await state()).tasks[0].action, 'mix')
  await shot('framantare')
  const before = await scene()
  await p.reload()
  await p.locator('#cta').waitFor()
  assert.deepEqual(await scene(), before)
  await frame(2100)
  assert.equal(await p.locator('#cta').textContent(), 'Coace')
  await tap('next')
  await frame(2300)
  await shot('coacere')
  assert.equal((await state()).tasks[0].action, 'bake')
  await frame(3200)
  await tap('next')
  await frame(3200)
  assert.equal((await state()).tasks[0].action, 'serve')
  await shot('servire')
  await frame(2200)
  assert.equal((await state()).cash, 129)
  assert.equal((await state()).sold, 1)
  await tap('settings')
  const paused = await state()
  await choose('profile', 'sound')
  await frame(5000)
  assert.deepEqual(await state(), paused)
  await choose('close')
  await resize(844, 390)
  await shot('orizontal')
  await tap('street')
  await frame(4600)
  assert.ok((await scene()).player.z > 4)
  await resize(1080, 810)
  await shot('strada')
  await p.mouse.move(626, 309)
  await p.mouse.down()
  await p.mouse.move(965, 304, { steps: 4 })
  await p.mouse.up()
  await frame(650)
  await shot('cartier')
  await tap('home')
  await p.locator('nav [data-act=entry]').tap()
  await frame(5100)
  assert.ok((await scene()).player.z < 1)
  await tap('storage')
  await choose('buy:0', 'prices', 'price:0:1', 'close')
  assert.equal((await state()).prices[0], 11)
  assert.equal((await state()).ingredients[0], 38)
  await tap('crew')
  await choose('hire:1', 'train:1')
  assert.equal((await state()).workers[1].routine.length, 3)
  await p.locator('dialog .note').waitFor({ state: 'hidden' })
  await shot('echipa')
  await choose('role:1:baker', 'hire:2', 'close')
  await p.locator('nav [data-act=finance]').tap()
  await choose('accept', 'upgrade:mix')
  assert.equal((await state()).level.mix, 1)
  assert.equal((await state()).contract.accepted, true)
  await p.locator('dialog .note').waitFor({ state: 'hidden' })
  await shot('afacere')
  await choose('close')
  await frame(39000)
  assert.ok((await state()).sold > 1)
  await shot('atelier')
  await resize(320, 568)
  await shot('compact')
  await tap('settings')
  await choose('profile', 'restart', 'erase')
  await frame(300)
  assert.equal((await state()).sold, 0)
  await resize(1280, 820)
  await shot('brutarie')
  const area = () => p.locator('#pins [data-act=serve]').boundingBox()
  const initialPin = await area()
  await tap('plus')
  await frame(700)
  const nearPin = await area()
  assert.ok(nearPin && initialPin && Math.abs(nearPin.y - initialPin.y) > 15)
  await tap('home')
  await frame(700)
  await tap('run')
  await p.touchscreen.tap(977, 508)
  await frame(700)
  const afterTap = await scene()
  assert.ok(afterTap.run && afterTap.player.x > 1)
  await shot('deplasare')
  assert.deepEqual(errors, [])
  console.log(
    'OK · producție, reluare, vânzare, profil, gesturi, cartier, prețuri, angajare, demonstrație, contract, echipament, resetare.',
  )
} finally {
  await browser?.close()
  await server.close()
}
