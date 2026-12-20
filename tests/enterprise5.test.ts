import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initial, command, encode, decode, tick } from '../src/v5/business.ts'
import * as old from '../src/v4/business.ts'
import { Navigation } from '../src/v5/nav.ts'
import { Session } from '../src/v5/session.ts'
import { createShops, destinations } from '../src/v5/shops.ts'
import { parking } from '../src/v5/traffic.ts'
test('V5 · credit, dobândă, numerar și salvare V4', () => {
  const g = decode(old.encode(old.initial()))
  const act = (action: string) => command(g, { type: 'enterprise', action }).ok
  assert.ok(act('borrow:100') && act('deposit:50'))
  assert.equal(g.cash, 170)
  assert.ok(!act('withdraw:100'))
  tick(g, 180)
  assert.equal(g.plus.interest, 3)
  assert.ok(act('withdraw:50') && act('repay:100'))
  assert.equal(g.cash, 95)
  assert.deepEqual(decode(encode(g)), g)
})
test('V5 · florărie, modelul comandat, autonomie, expirare și reluare', () => {
  const g = initial(),
    act = (action: string) => command(g, { type: 'enterprise', action }).ok
  assert.ok(act('leaseFlora') && act('stem:2') && !act('tie') && act('undo'))
  for (const i of g.plus.flora.order) assert.ok(act('stem:' + i))
  assert.ok(act('tie'))
  assert.equal(g.plus.flora.sold, 1)
  assert.ok(act('florist'))
  command(g, { type: 'autoSupply' })
  tick(g, 18)
  const copy = decode(encode(g))
  tick(g, 400)
  for (let i = 0; i < 12000; i++) tick(copy, 1 / 30)
  assert.deepEqual(copy, g)
  assert.ok(g.plus.flora.sold > 3 && g.plus.flora.waste)
  assert.deepEqual(decode(encode(g)), g)
})
test('V5 · transport fizic, grilă și rotație', () => {
  const s = new Session(initial(), new Navigation([...createShops().obstacles, ...parking]))
  const act = (action: string) => s.handle({ type: 'enterprise', action }).ok
  assert.ok(!act('pickup:0'))
  function go(p: { x: number; z: number }) {
    assert.ok(s.go(p))
    s.advance(32)
    assert.ok(Math.hypot(s.player.x - p.x, s.player.z - p.z) < 0.1)
  }
  go(destinations.depot)
  assert.ok(act('pickup:0') && !act('pickup:0') && !act('unload:0'))
  go(destinations.flora)
  assert.ok(!act('unload:0'))
  go({ x: 0.35, z: -0.08 })
  assert.ok(act('unload:0'))
  assert.equal(s.g.ingredients[0], 48)
  assert.ok(s.handle({ type: 'furniture', slot: 0, item: 'shelf' }).ok)
  const place = (x: number, z: number) => s.handle({ type: 'place', slot: 0, x, z, r: 1 }).ok
  assert.ok(!place(3, 3.75) && !place(0, 0) && place(3, -1))
  assert.deepEqual(decode(encode(s.g)), s.g)
})

test('V5 · trei programe independente, predare și primă încasată o singură dată', () => {
  const s = new Session(initial(), new Navigation())
  for (const action of ['mix', 'bake', 'serve'] as const) {
    assert.ok(s.dispatch({ action, product: 0 }))
    s.advance(6)
  }
  const act = (action: string) => s.handle({ type: 'enterprise', action }).ok
  assert.ok(act('lesson:0'))
  assert.ok(s.handle({ type: 'clear' }).ok)
  assert.ok(s.handle({ type: 'hire', worker: 1 }).ok)
  assert.ok(act('teach:0:1'))
  assert.deepEqual(
    s.g.workers[1].routine.map((j) => j.action),
    ['mix', 'bake', 'serve'],
  )
  assert.ok(!act('claim'))
  s.advance(60)
  assert.ok(s.g.sold > 1)
  assert.ok(s.handle({ type: 'role', worker: 1, role: 'all' }).ok)
  s.advance(160)
  assert.ok(s.g.sold >= 5)
  assert.ok(act('claim') && !act('claim'))
  assert.deepEqual(decode(encode(s.g)), s.g)
})
test('V5 · interval între comenzi și reluare după legare', () => {
  const g = initial(),
    act = (action: string) => command(g, { type: 'enterprise', action }).ok
  assert.ok(act('leaseFlora'))
  for (const i of g.plus.flora.order) assert.ok(act('stem:' + i))
  assert.ok(act('tie') && !act('stem:1'))
  const copy = decode(encode(g))
  tick(copy, 11)
  tick(g, 11)
  assert.deepEqual(copy, g)
  assert.ok(act('stem:1'))
})
test('V5 · salvare V4 cu mobilier, contract și renovare', () => {
  const g = old.initial()
  assert.ok(old.command(g, { type: 'furniture', slot: 1, item: 'plant' }).ok)
  assert.ok(old.command(g, { type: 'accept' }).ok)
  assert.ok(old.command(g, { type: 'renovate' }).ok)
  const raw = old.encode(g)
  const { plus, ...migrated } = decode(raw)
  assert.deepEqual(migrated, g)
  assert.equal(plus.balance, 0)
  assert.deepEqual(old.decode(raw), g)
})
test('V5 · salariul florarului se acumulează proporțional, inclusiv la întreruperea turei', () => {
  const g = initial(),
    act = (action: string) => command(g, { type: 'enterprise', action }).ok
  assert.ok(act('leaseFlora') && act('florist'))
  tick(g, 89.9)
  assert.ok(act('florist'))
  tick(g, 90.1)
  assert.equal(g.ledger.wages, 15)
  const next = decode(encode(g))
  assert.ok(command(next, { type: 'enterprise', action: 'florist' }).ok)
  tick(next, 0.1)
  assert.equal(next.ledger.wages, 16)
})
