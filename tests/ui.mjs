import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 4173 } })
const url = server.resolvedUrls.local[0]
const executablePath =
  process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
let browser
const errors = []
try {
  browser = await chromium.launch({ executablePath })
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(3500)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url())
  })
  await page.goto(url)
  await page.locator('#loading').waitFor({ state: 'detached' })
  const button = (id) => page.locator('[data-do="' + id + '"]').last()
  const tap = async (...ids) => {
    for (const id of ids) await button(id).tap()
  }
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('franciza-v1')).game)
  const reload = async () => {
    const before = await state()
    await page.reload()
    await page.locator('#loading').waitFor({ state: 'detached' })
    assert.deepEqual(await state(), before)
  }
  const capture = async (name) => {
    await page.locator('#stage:not([data-activity])').waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(1100)
    await page.screenshot({ path: 'screenshots/' + name + '.png' })
  }
  async function layout(width, height) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(60)
    const issues = await page.evaluate(() => {
      const bad = []
      for (const node of document.querySelectorAll('#hud,#stock,#guide,#world,nav,.key,article')) {
        const rect = node.getBoundingClientRect()
        if (
          rect.left < -1 ||
          rect.right > innerWidth + 1 ||
          rect.bottom > innerHeight + 1 ||
          rect.top < -1 ||
          node.scrollWidth > node.clientWidth + 2 ||
          (node.tagName !== 'ARTICLE' && node.scrollHeight > node.clientHeight + 2)
        )
          bad.push(node.id || node.className || node.tagName)
      }
      return bad
    })
    assert.deepEqual(issues, [], width + 'x' + height + ' overlap ' + issues)
  }
  const sizes = [
    [320, 568],
    [375, 667],
    [430, 932],
    [768, 1024],
    [820, 1180],
    [1024, 768],
    [1440, 900],
    [844, 390],
    [390, 844],
  ]
  for (const size of sizes) await layout(...size)
  await capture('01-brutarie')
  await tap('sound', 'bake')
  assert.match(await page.innerText('#guide'), /Urmează/)
  await page.locator('.spot.mix').tap()
  await reload()
  assert.equal(await button('sound').getAttribute('aria-pressed'), 'false')
  await tap('sound')
  await page.locator('.spot.bake').tap()
  await page.locator('.spot.sell').tap()
  assert.equal((await state()).cash, 24)
  for (const size of sizes) await layout(...size)
  await capture('02-cerere')
  await page.locator('article').waitFor()
  await tap('loaf', 'mix')
  await reload()
  await tap('bake', 'sell')
  await capture('03-inregistrare')
  await tap('mark0')
  assert.equal(await button('assign').isDisabled(), true)
  await tap('mark1', 'assign')
  assert.deepEqual((await state()).routine, ['mix', 'bake'])
  for (const size of sizes) await layout(...size)
  await layout(1180, 820)
  await capture('07-tableta-orizontal')
  await layout(390, 844)
  await capture('08-echipa')
  await layout(844, 390)
  await capture('04-orizontal')
  await layout(820, 1180)
  await tap('wait', 'wait')
  await capture('05-tableta')
  await tap('sell')
  await reload()
  assert.equal((await state()).cursor, 1)
  await tap('ledger')
  assert.match(await page.innerText('article'), /Bilanțul/)
  await tap('close', 'wait', 'sell', 'wait', 'sell')
  assert.equal((await state()).best[3], 16)
  await layout(390, 844)
  await capture('06-profit')
  await page.locator('article').waitFor()
  await tap('another', 'cake', 'mix', 'bake', 'sell', 'mix', 'bake', 'sell')
  await reload()
  assert.deepEqual((await state()).best, { 2: 15, 3: 16 })
  await tap(
    'another',
    'menu',
    'loaf',
    'mix',
    'bake',
    'sell',
    'preset1',
    'preset0',
    'assign',
    'wait',
    'wait',
    'sell',
    'wait',
    'sell',
    'wait',
    'sell',
  )
  assert.equal((await state()).cash, 24 + 16 + 15 + 16)
  await tap('repeat', 'loaf', 'mix', 'bake', 'sell', 'assign', 'mix')
  assert.equal((await state()).cursor, 0)
  await tap('settings', 'reset', 'close', 'settings', 'reset', 'erase')
  assert.equal((await state()).cash, 20)
  assert.deepEqual(errors, [])
  console.log(
    'Playwright Chromium OK · 10 dimensiuni · 2 scenarii · 2 moduri · reluare · 8 capturi',
  )
} finally {
  await browser?.close()
  server.httpServer.close()
}
