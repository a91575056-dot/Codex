import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  command,
  decode,
  encode,
  hireCost,
  initial,
  nextJob,
  ownershipCost,
  products,
  profit,
  rank,
  rentPerDay,
  dayLength,
  tick,
  type Action,
  type Command,
  type Game,
} from '../src/v3/business.ts'

function accept(g: Game, cmd: Command) {
  const result = command(g, cmd)
  assert.ok(result.ok, result.message)
}
function reject(g: Game, cmd: Command) {
  const before = encode(g)
  assert.equal(command(g, cmd).ok, false)
  assert.equal(encode(g), before)
}
function work(g: Game, action: Action, product = 0, worker = 0) {
  accept(g, { type: 'work', worker, action, product })
  const task = g.tasks[worker]!
  tick(g, task.duration)
  assert.equal(g.tasks[worker], null)
  return task.duration
}

test('V3 · același timp simulat produce aceleași tranzacții la orice frecvență', () => {
  const a = initial(),
    b = initial(),
    c = initial()
  for (const g of [a, b, c]) accept(g, { type: 'hire', worker: 1 })
  tick(a, dayLength)
  for (let i = 0; i < dayLength * 30; i++) tick(b, 1 / 30)
  for (let i = 0; i < dayLength * 60; i++) tick(c, 1 / 60)
  assert.deepEqual(a, b)
  assert.deepEqual(a, c)
  assert.equal(a.ledger.rent, rentPerDay)
  assert.equal(a.ledger.wages, hireCost + a.workers[1].wage)
  assert.equal(a.ledger.utilities, 4)
  assert.ok(a.reputation < 50 && a.lost > 0)
})

test('V3 · toate rețetele consumă exact ingredientele indicate, cuptorul facturează o dată', () => {
  assert.ok(products.length >= 6)
  for (const [index, product] of products.entries()) {
    const g = initial()
    reject(g, { type: 'work', worker: 0, action: 'bake', product: index })
    const initialStock = [...g.ingredients]
    work(g, 'mix', index)
    assert.deepEqual(
      g.ingredients,
      initialStock.map((n, i) => n - product.recipe[i]),
    )
    assert.equal(g.dough[index], 1)
    work(g, 'bake', index)
    assert.equal(g.dough[index], 0)
    assert.equal(g.stock[index], 1)
    assert.equal(g.ledger.utilities, 1)
  }
})

test('V3 · prețul afișat la intrare rămâne fix și serviciul rezervă clientul', () => {
  const g = initial()
  for (let product = 0; product < products.length; product++)
    accept(g, { type: 'price', product, price: 50 })
  work(g, 'mix')
  work(g, 'bake')
  tick(g, 129.9 - g.time)
  assert.equal(g.customers.length, 1)
  assert.ok(g.lost > 0)
  accept(g, { type: 'work', worker: 0, action: 'serve', product: 0 })
  assert.equal(g.stock[0], 0)
  assert.equal(g.ledger.revenue, 0)
  const after = decode(encode(g))
  tick(after, 3)
  assert.equal(after.customers.length, 0)
  assert.equal(after.ledger.revenue, 10)
  assert.equal(after.sold, 1)
  assert.equal(profit(after), 9)
  assert.equal(after.cash, initial().cash + profit(after))
})

test('V3 · rezervările împiedică dublarea, iar casierul nu poate frământa', () => {
  const g = initial()
  for (const worker of [1, 2]) accept(g, { type: 'hire', worker })
  accept(g, { type: 'work', worker: 0, action: 'mix', product: 0 })
  reject(g, { type: 'work', worker: 1, action: 'mix', product: 0 })
  reject(g, { type: 'work', worker: 2, action: 'mix', product: 1 })
  reject(g, { type: 'work', worker: 0, action: 'mix', product: 0 })
  tick(g, 3)
  accept(g, { type: 'work', worker: 1, action: 'bake', product: 0 })
  accept(g, { type: 'work', worker: 0, action: 'mix', product: 1 })
  reject(g, { type: 'dismiss', worker: 1 })
  tick(g, 5)
  assert.equal(g.stock[0], 1)
  assert.equal(g.dough[1], 1)
  assert.deepEqual(nextJob(g, 2), { action: 'serve', product: 0 })
})

test('V3 · rutina repetă demonstrația, persistă la reluare și păstrează stocul pentru lot', () => {
  const g = initial()
  accept(g, { type: 'accept' })
  work(g, 'mix')
  work(g, 'bake')
  accept(g, { type: 'hire', worker: 1 })
  accept(g, { type: 'train', worker: 1 })
  accept(g, { type: 'clear' })
  assert.deepEqual(g.demo, [])
  assert.equal(g.workers[1].routine.length, 2)
  for (const action of ['mix', 'bake', 'mix', 'bake'] as const) {
    const expected = { action, product: 0 }
    assert.deepEqual(nextJob(g, 1), expected)
    accept(g, { type: 'work', worker: 1, ...expected })
    tick(g, 0.65)
    assert.deepEqual(decode(encode(g)), g)
    tick(g, 4)
  }
  assert.equal(g.stock[0], 3)
  accept(g, { type: 'deliver' })
  assert.equal(g.contracts, 1)
  assert.equal(g.stock[0], 0)
  assert.equal(g.ledger.revenue, 42)
  reject(g, { type: 'deliver' })
})

test('V3 · termenul contractului contează, fără penalizare pentru oferte ignorate', () => {
  const g = initial(),
    free = initial()
  accept(g, { type: 'accept' })
  reject(g, { type: 'deliver' })
  tick(g, dayLength)
  tick(free, dayLength)
  assert.equal(g.contract.accepted, false)
  assert.equal(g.reputation, free.reputation - 6)
  assert.equal(g.contract.reward, free.contract.reward)
})

test('V3 · aprovizionarea modifică soldul, creditul de urgență nu creează marfă gratuită', () => {
  const g = initial()
  accept(g, { type: 'buy', supplier: 2 })
  assert.equal(g.cash, 64)
  assert.equal(g.ingredients[0], 48)
  tick(g, dayLength * 4)
  reject(g, { type: 'buy', supplier: 0 })
  for (let i = 0; i < 24; i++) work(g, 'mix', 0)
  reject(g, { type: 'work', worker: 0, action: 'mix', product: 0 })
  const cash = g.cash
  accept(g, { type: 'buy', supplier: 0 })
  assert.equal(g.cash, cash - 14)
  assert.equal(g.ingredients[0], 16)
  reject(g, { type: 'buy', supplier: 0 })
})

test('V3 · echipamentul și practica reduc durata, fără recalcul retroactiv', () => {
  const g = initial()
  accept(g, { type: 'work', worker: 0, action: 'mix', product: 0 })
  const first = g.tasks[0]!.duration
  accept(g, { type: 'upgrade', action: 'mix' })
  assert.equal(g.tasks[0]!.duration, first)
  tick(g, first)
  const faster = work(g, 'mix')
  assert.ok(faster < first)
  for (let i = 0; i < 5; i++) work(g, 'mix')
  assert.equal(g.workers[0].skill, 2)
  assert.ok(work(g, 'mix') < faster)
  assert.equal(profit(g), 0)
  assert.equal(g.cash, initial().cash - g.ledger.investment)
})

test('V3 · o echipă autonomă ajunge proprietar fără injecții de capital', () => {
  const g = initial()
  assert.equal(rank(g), 'Brutar')
  accept(g, { type: 'hire', worker: 1 })
  accept(g, { type: 'hire', worker: 2 })
  assert.equal(rank(g), 'Manager')
  reject(g, { type: 'own' })
  // Test the economic schedule only. The caller issues station orders once per
  // simulated second; rendering, waiting for the camera and movement are excluded.
  for (let i = 0; i < dayLength * 20 && g.cash < ownershipCost; i++) {
    if (g.ingredients.some((n) => n < 2) && g.cash >= 56) accept(g, { type: 'buy', supplier: 2 })
    for (const id of [1, 2]) {
      const job = nextJob(g, id)
      if (job) accept(g, { type: 'work', worker: id, ...job })
    }
    tick(g, 1)
    assert.ok(g.ingredients.every((n) => n >= 0) && g.stock.every((n) => n >= 0))
    assert.equal(g.cash, initial().cash + profit(g) - g.ledger.investment)
  }
  accept(g, { type: 'own' })
  assert.equal(rank(g), 'Proprietar')
  const previousRent = g.ledger.rent
  tick(g, dayLength)
  assert.equal(g.ledger.rent, previousRent)
  assert.deepEqual(decode(encode(g)), g)
})

test('V3 · salvările corupte, incompatibile sau cu rezervări imposibile se resping', () => {
  const g = initial()
  work(g, 'mix')
  work(g, 'bake')
  accept(g, { type: 'work', worker: 0, action: 'serve', product: 0 })
  tick(g, 0.125)
  for (const invalid of [
    null,
    '',
    '{',
    '{}',
    JSON.stringify({ version: 1, game: g }),
    encode({ ...g, cash: 0 }),
    encode({ ...g, customers: [] }),
    encode({ ...g, stock: [] }),
  ])
    assert.deepEqual(decode(invalid), initial())
  reject(g, { type: 'price', product: 0, price: NaN })
  reject(g, { type: 'role', worker: 2, role: 'all' })
  const saved = decode(encode(g))
  tick(g, 360)
  tick(saved, 360)
  assert.deepEqual(g, saved)
})
