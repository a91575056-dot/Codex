import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as legacy from '../src/v3/business.ts'
import {
  type Command,
  type Game,
  baristaWage,
  cafeBuy,
  cafeLease,
  cafeRent,
  campaignCost,
  command,
  dayLength,
  decode,
  encode,
  furnitureCosts,
  hireCost,
  initial,
  nextJob,
  onDuty,
  ownershipCost,
  profit,
  renovationCost,
  rentPerDay,
  rival,
  tick,
} from '../src/v4/business.ts'

function apply(g: Game, ...commands: Command[]) {
  for (const c of commands) {
    const r = command(g, c)
    assert.equal(r.ok, true, c.type + ' · ' + r.message)
    balance(g)
  }
}

function balance(g: Game) {
  assert.equal(g.cash, 120 + profit(g) - g.ledger.investment)
  assert.equal(g.cafe.queue, g.cafe.orders.length)
}

function refused(g: Game, c: Command) {
  const before = encode(g)
  assert.equal(command(g, c).ok, false)
  assert.equal(encode(g), before)
}

test('V4 · importă o pâine V3 în curs și achită exact o dată la prețul rezervat', () => {
  const before = legacy.initial()
  for (const action of ['mix', 'bake', 'serve'] as const) {
    assert.ok(legacy.command(before, { type: 'work', worker: 0, product: 0, action }).ok)
    legacy.tick(before, action === 'serve' ? 0.3 : 4)
  }
  const v3 = legacy.encode(before)
  const g = decode(v3)
  assert.equal(g.tasks[0]?.customer, 1)
  assert.equal(g.cafe.status, 'closed')
  assert.equal(g.campaign, 0)
  assert.equal(g.ledger.marketing, 0)
  assert.equal(JSON.parse(encode(g)).version, 4)
  tick(g, 2)
  assert.equal(g.cash, 129)
  assert.equal(g.sold, 1)
  assert.equal(g.demo.length, 3)
  assert.deepEqual(decode(encode(g)), g)
  assert.deepEqual(legacy.decode(v3), before)
  const bad = JSON.parse(v3)
  bad.game.workers[1].wage = -5
  assert.deepEqual(decode(JSON.stringify(bad)), initial())
})

test('V4 · serviciu manual cu preț rezervat, marfă, chirie proporțională și închiderea spațiului', () => {
  const g = initial()
  refused(g, { type: 'buyCafe' })
  refused(g, { type: 'coffee' })
  apply(g, { type: 'leaseCafe' }, { type: 'coffeePrice', price: 30 })
  refused(g, { type: 'leaseCafe' })
  refused(g, { type: 'coffeePrice', price: 31 })
  apply(g, { type: 'coffee' })
  refused(g, { type: 'coffee' })
  assert.equal(g.cash, 120 - cafeLease + 9 - 1)
  assert.equal(g.cafe.beans, 7)
  assert.equal(g.cafe.sold, 1)
  assert.equal(g.cafe.revenue, 9)
  tick(g, dayLength / 2)
  assert.ok(g.cafe.lost > 0)
  assert.equal(g.cafe.cost, 1 + cafeRent / 2)
  apply(g, { type: 'endLease' })
  refused(g, { type: 'endLease' })
  refused(g, { type: 'beans' })
  tick(g, dayLength / 2)
  assert.equal(g.ledger.rent, rentPerDay + cafeRent / 2)
  assert.equal(g.cafe.beans, 0)
  assert.deepEqual(decode(encode(g)), g)
})

test('V4 · același bilanț la 30 și 60 de actualizări pe secundă, inclusiv serviciul barista', () => {
  const a = initial(),
    b = initial(),
    c = initial()
  for (const g of [a, b, c])
    apply(g, { type: 'leaseCafe' }, { type: 'barista' }, { type: 'campaign' }, { type: 'autoSupply' })
  tick(a, dayLength)
  for (let i = 0; i < dayLength * 30; i++) tick(b, 1 / 30)
  for (let i = 0; i < dayLength * 60; i++) tick(c, 1 / 60)
  assert.deepEqual(a, b)
  assert.deepEqual(a, c)
  assert.ok(a.cafe.sold > 8)
  assert.equal(a.ledger.wages, baristaWage)
  assert.equal(a.ledger.rent, rentPerDay + cafeRent)
  assert.equal(a.ledger.utilities, a.cafe.sold + 4)
  assert.equal(a.cafe.cost, a.cafe.sold + baristaWage + cafeRent + a.ledger.materials)
  assert.ok(a.cafe.beans >= 2)
  assert.equal(a.ledger.marketing, campaignCost)
  assert.equal(a.campaign, 0)
  balance(a)
})

test('V4 · reluarea la o zecime înaintea servirii, concedierea și expirarea comenzii', () => {
  const g = initial()
  apply(g, { type: 'leaseCafe' }, { type: 'barista' })
  tick(g, 2.9)
  const h = decode(encode(g))
  assert.equal(h.cafe.service, 29)
  apply(h, { type: 'barista' })
  tick(g, 0.1)
  tick(h, 0.1)
  assert.equal(h.cafe.sold, 0)
  assert.equal(g.cafe.sold, 1)
  tick(h, 42)
  assert.ok(h.cafe.lost >= 1)
  assert.ok(h.cafe.orders.every((o) => o.expires > 45))
  assert.ok(h.cafe.queue <= 3)
  assert.deepEqual(decode(encode(h)), h)
})

test('V4 · costul programelor, diferențele salariale, pauza și oboseala', () => {
  const low = initial(),
    high = initial()
  for (const g of [low, high]) {
    refused(g, { type: 'shift', worker: 1, shift: 'rest' })
    apply(g, { type: 'hire', worker: 1 }, { type: 'shift', worker: 1, shift: 'early' })
    refused(g, { type: 'wage', worker: 1, wage: 7 })
    refused(g, { type: 'wage', worker: 1, wage: 33 })
    apply(
      g,
      { type: 'wage', worker: 1, wage: g === low ? 8 : 32 },
      { type: 'work', worker: 1, action: 'mix', product: 0 },
    )
    refused(g, { type: 'shift', worker: 1, shift: 'rest' })
  }
  assert.ok(high.tasks[1]!.duration < low.tasks[1]!.duration)
  for (const g of [low, high]) {
    tick(g, 90)
    assert.equal(onDuty(g, 1), false)
    assert.equal(g.ledger.wages, hireCost + g.workers[1].wage / 2)
    assert.ok(g.workers[1].fatigue > 0)
    refused(g, { type: 'work', worker: 1, action: 'mix', product: 0 })
    assert.equal(nextJob(g, 1), null)
    tick(g, 90)
    assert.equal(g.workers[1].fatigue, 0)
    assert.equal(onDuty(g, 1), true)
    apply(g, { type: 'shift', worker: 1, shift: 'late' })
    assert.equal(onDuty(g, 1), false)
    tick(g, 90)
    assert.equal(onDuty(g, 1), true)
    apply(g, { type: 'shift', worker: 1, shift: 'rest' })
    assert.equal(onDuty(g, 1), false)
  }
})
test('V4 · o tură se încheie fără a pierde comanda ori plata ultimelor secunde', () => {
  const g = initial()
  apply(g, { type: 'hire', worker: 1 }, { type: 'shift', worker: 1, shift: 'early' })
  tick(g, 89)
  apply(g, { type: 'work', worker: 1, action: 'mix', product: 0 })
  tick(g, 1)
  assert.equal(onDuty(g, 1), true)
  assert.equal(g.dough[0], 0)
  tick(g, 5)
  assert.equal(g.dough[0], 1)
  assert.equal(onDuty(g, 1), false)
  assert.ok(g.workers[1].payroll > 0)
})

test('V4 · piesele pot fi mutate, stocate și refolosite fără costuri sau duplicate', () => {
  const g = initial()
  refused(g, { type: 'furniture', slot: 4, item: 'plant' })
  apply(
    g,
    { type: 'furniture', slot: 0, item: 'plant' },
    { type: 'furniture', slot: 2, item: 'plant' },
  )
  assert.deepEqual(g.furniture, [null, null, 'plant'])
  assert.equal(g.ledger.investment, furnitureCosts.plant)
  apply(g, { type: 'furniture', slot: 2, item: 'shelf' }, { type: 'buy', supplier: 0 })
  assert.equal(g.ingredients[0], 42)
  assert.deepEqual(g.stored, ['plant'])
  apply(g, { type: 'furniture', slot: 2, item: null }, { type: 'furniture', slot: 1, item: 'plant' })
  assert.deepEqual(g.stored, ['shelf'])
  assert.equal(g.ledger.investment, furnitureCosts.plant + furnitureCosts.shelf)
  refused(g, { type: 'renovate' })
  assert.deepEqual(decode(encode(g)), g)
})
test('V4 · marketingul accelerează cererea, masa crește răbdarea și promoția rivalului se rotește', () => {
  const g = initial(),
    control = initial()
  const offer = rival(g)
  apply(g, { type: 'campaign' }, { type: 'furniture', slot: 0, item: 'table' })
  refused(g, { type: 'campaign' })
  tick(g, 15)
  tick(control, 15)
  assert.ok(g.nextArrival < control.nextArrival)
  assert.equal(g.customers[1].maxPatience, control.customers[1].maxPatience + 20)
  tick(g, dayLength - 15)
  assert.notEqual(rival(g).product, offer.product)
})
test('V4 · contractul rapid acordă bonus la livrare și penalizare la întârziere', () => {
  const g = initial(),
    h = initial(),
    control = initial()
  for (const store of [g, h]) apply(store, { type: 'express' })
  refused(g, { type: 'accept' })
  assert.equal(g.contract.reward, 57)
  assert.equal(g.contract.left, 90)
  for (let i = 0; i < 3; i++)
    for (const action of ['mix', 'bake'] as const) {
      apply(g, { type: 'work', worker: 0, action, product: 0 })
      tick(g, 4)
    }
  const after = decode(encode(g))
  apply(after, { type: 'deliver' })
  assert.equal(after.cash, 120 - 3 + 57)
  assert.equal(after.contract.express, false)
  tick(h, 90)
  tick(control, 90)
  assert.equal(h.reputation, control.reputation - 10)
})
test('V4 · respinge cozi, piese, salarii și tarife nevalide în salvări', () => {
  const g = initial()
  apply(g, { type: 'leaseCafe' })
  const invalid: Game[] = [
    { ...g, cafe: { ...g.cafe, queue: 2 } },
    { ...g, cafe: { ...g.cafe, service: 5 } },
    { ...g, cafe: { ...g.cafe, price: 31 } },
    { ...g, cafe: { ...g.cafe, orders: [{ price: 4, expires: 90 }] } },
    { ...g, furniture: ['table', null, null], stored: ['table'] },
    { ...g, workers: g.workers.map((w, i) => (i ? { ...w, wage: 300 } : w)) },
    { ...g, contract: { ...g.contract, express: true } },
  ]
  for (const item of invalid) assert.deepEqual(decode(encode(item)), initial())
})
test('V4 · reinvestirea poate finanța ambele proprietăți și toate renovările', () => {
  let g = initial()
  apply(g, { type: 'hire', worker: 1 }, { type: 'hire', worker: 2 }, { type: 'autoSupply' })
  for (let t = 0; t < dayLength * 20 && g.cafe.status !== 'owned'; t++) {
    if (g.cafe.status === 'closed' && g.cash >= 140)
      apply(g, { type: 'leaseCafe' }, { type: 'barista' })
    if (g.reno < 3 && g.cash >= renovationCost(g) + 90) apply(g, { type: 'renovate' })
    if (!g.owned && g.cash >= ownershipCost + 90) apply(g, { type: 'own' })
    if (g.cafe.status === 'rent' && g.cash >= cafeBuy + 90) apply(g, { type: 'buyCafe' })
    for (const worker of [1, 2]) {
      const job = nextJob(g, worker)
      if (job) apply(g, { type: 'work', worker, ...job })
    }
    if (!g.contract.accepted) apply(g, { type: 'accept' })
    if (g.stock[g.contract.product] >= g.contract.qty) apply(g, { type: 'deliver' })
    tick(g, 1)
    balance(g)
    if (t % 60 === 0) {
      const resumed = decode(encode(g))
      assert.deepEqual(resumed, g)
      g = resumed
    }
  }
  assert.ok(g.owned && g.cafe.status === 'owned')
  assert.equal(g.reno, 3)
  refused(g, { type: 'renovate' })
  refused(g, { type: 'endLease' })
  refused(g, { type: 'buyCafe' })
  const rent = g.ledger.rent
  tick(g, dayLength)
  assert.equal(g.ledger.rent, rent)
  balance(g)
})
test('V4 · parteneriatul măsoară doar săptămâna semnată și plătește o singură dată', () => {
  const g = initial()
  apply(g, { type: 'leaseCafe' }, { type: 'coffee' }, { type: 'sponsor', patron: 'library' })
  refused(g, { type: 'sponsor', patron: 'fair' })
  assert.equal(g.plan?.cups, 1)
  apply(g, { type: 'barista' }, { type: 'autoSupply' }, { type: 'coffeePrice', price: 9 })
  tick(g, dayLength * 7 - 0.1)
  const copy = decode(encode(g))
  assert.deepEqual(copy, g)
  tick(copy, 0.1)
  assert.ok(copy.plan?.won)
  assert.equal(copy.honors, 1)
  assert.equal(copy.plan.cups, copy.cafe.sold - 1)
  assert.equal(copy.ledger.revenue - copy.cafe.revenue, 85)
  tick(copy, 2)
  assert.equal(copy.ledger.revenue - copy.cafe.revenue, 85)
  apply(copy, { type: 'sponsor', patron: 'fair' })
  tick(copy, 7 * dayLength)
  assert.equal(copy.plan.won, false)
  assert.equal(copy.honors, 1)
  assert.deepEqual(decode(encode(copy)), copy)
  balance(copy)
})
test('V4 · prețul minim erodează lichiditatea, iar prețul excesiv reduce volumul la Zori', () => {
  const results = [6, 9, 12].map((price) => {
    const g = initial()
    apply(
      g,
      { type: 'leaseCafe' },
      { type: 'coffee' },
      { type: 'sponsor', patron: 'library' },
      { type: 'barista' },
      { type: 'autoSupply' },
      { type: 'coffeePrice', price },
    )
    tick(g, 7 * dayLength)
    balance(g)
    return [g.plan!.cups, g.cafe.revenue, g.cafe.cost, g.cash, g.plan!.won]
  })
  assert.deepEqual(results, [
    [37, 231, 308, -176, false],
    [59, 540, 390, 136, true],
    [9, 117, 240, -222, false],
  ])
})
