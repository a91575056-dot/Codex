import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Session } from '../src/v3/session.ts'
import { initial, ownershipCost, profit } from '../src/v3/business.ts'
import { Navigation, distance, posts } from '../src/v3/nav.ts'
const nav = new Navigation()
test('O comandă completă include deplasarea, reluarea și plata o singură dată', () => {
  let s = new Session(initial(), nav)
  for (const action of ['mix', 'bake', 'serve'] as const) {
    assert.ok(s.dispatch({ action, product: 0 }))
    s.advance(0.2)
    s = Session.load(s.save(), nav)
    s.advance(7)
  }
  assert.equal(s.g.sold, 1)
  assert.equal(s.g.ledger.revenue, 10)
  assert.equal(s.g.demo.length, 3)
})
test('Cartierul este accesibil prin mers, inclusiv după o pauză', () => {
  const s = new Session(initial(), nav)
  s.go({ x: 3, z: 6.5 })
  s.advance(9)
  assert.ok(s.outside)
  s.paused = true
  const raw = s.save()
  s.advance(120)
  assert.equal(s.save(), raw)
  s.paused = false
  s.dispatch({ action: 'mix', product: 0 })
  s.advance(9)
  assert.ok(!s.outside)
  assert.equal(s.g.dough[0], 1)
})
test('O echipă poate servi clienți fără comenzile jucătorului', () => {
  const s = new Session(initial(), nav)
  for (const worker of [1, 2]) s.handle({ type: 'hire', worker })
  s.advance(60)
  assert.ok(s.g.sold >= 2)
  assert.ok(s.g.workers[2].completed > 0)
})

test('V3 · reluarea în mers păstrează clienții, traseele și momentul încasării', () => {
  const live = new Session(initial(), nav)
  for (const worker of [1, 2]) live.handle({ type: 'hire', worker })
  live.advance(0.82)
  assert.ok(live.staff[1].walking)
  let loaded = Session.load(live.save(), nav)
  for (const seconds of [11.48, 3.12, 1.53, 5.41, 9.7, 8.22]) {
    live.advance(seconds)
    loaded.advance(seconds)
    assert.equal(loaded.save(), live.save())
    loaded = Session.load(loaded.save(), nav)
  }
  assert.ok(live.g.sold > 0)
})

test('V3 · traseul corupt se ignoră fără pierderea contabilității', () => {
  const s = new Session(initial(), nav)
  s.handle({ type: 'buy', supplier: 2 })
  s.dispatch({ action: 'mix', product: 0 })
  s.advance(0.3)
  const data = JSON.parse(s.save())
  data.player.path = [{ x: '-1', z: 0 }]
  const loaded = Session.load(JSON.stringify(data), nav)
  assert.deepEqual(loaded.g, s.g)
  assert.equal(loaded.player.walking, false)
  assert.equal(loaded.player.job, null)
})

test('V3 · după prima vânzare, casierul își face loc la tejghea', () => {
  const sim = new Session(initial(), nav)
  for (const action of ['mix', 'bake', 'serve'] as const) {
    assert.ok(sim.dispatch({ action, product: 0 }))
    sim.advance(5)
  }
  assert.equal(sim.g.sold, 1)
  for (const worker of [1, 2]) sim.handle({ type: 'hire', worker })
  for (let t = 0; t < 400; t++) {
    sim.advance(0.1)
    if (sim.g.tasks[2]) {
      assert.ok(distance(sim.player, sim.staff[2]) > 0.5)
      assert.equal(Session.load(sim.save(), nav).save(), sim.save())
      return
    }
  }
  assert.fail('Casierul nu a preluat o comandă')
})

test('V3 · echipa atinge proprietatea cu deplasări, salarii și contracte', () => {
  const sim = new Session(initial(), nav)
  for (const worker of [1, 2]) sim.handle({ type: 'hire', worker })
  const g = sim.g
  for (let t = 0; t < 1800 && g.cash < ownershipCost; t++) {
    if (g.ingredients.some((n) => n < 2) && g.cash >= 56) sim.handle({ type: 'buy', supplier: 2 })
    const contract = g.contract
    if (contract.accepted && g.stock[contract.product] >= contract.qty)
      sim.handle({ type: 'deliver' })
    if (!g.contract.accepted) sim.handle({ type: 'accept' })
    sim.advance(1)
  }
  assert.ok(g.contracts > 0 && g.ledger.wages > 0 && g.ledger.rent > 0)
  assert.ok(sim.handle({ type: 'own' }).ok)
  assert.equal(g.cash, initial().cash + profit(g) - ownershipCost)
  assert.equal(Session.load(sim.save(), nav).save(), sim.save())
})

test('V3 · clientul nou ajunge la tejghea înaintea unei serviri din stoc', () => {
  const g = initial()
  g.customers = []
  g.nextArrival = 1
  g.stock.fill(1)
  const s = new Session(g, nav)
  s.go(posts.serve)
  s.advance(1.1)
  const product = g.customers[0].product
  assert.ok(s.dispatch({ action: 'serve', product }))
  s.advance(0.2)
  assert.ok(s.guests[0].body.walking)
  assert.equal(g.tasks[0], null)
  assert.equal(g.stock[product], 1)
  const loaded = Session.load(s.save(), nav)
  assert.equal(loaded.save(), s.save())
  loaded.advance(6)
  assert.equal(loaded.g.stock[product], 0)
  assert.equal(loaded.g.sold, 1)
})
