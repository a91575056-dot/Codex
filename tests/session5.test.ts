import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { Session as Session3 } from '../src/v3/session.ts'
import { initial as initial3 } from '../src/v3/business.ts'
import { Navigation as Navigation3 } from '../src/v3/nav.ts'
import { Session } from '../src/v5/session.ts'
import { initial, furnitureCosts } from '../src/v5/business.ts'
import { createShops, destinations, roomAt } from '../src/v5/shops.ts'
import { Navigation, type Point, distance, posts, slots, inside } from '../src/v5/nav.ts'
import { createFurnishings } from '../src/v5/living.ts'
import { crossings, parking, walkSignal, Traffic } from '../src/v5/traffic.ts'

// Exercise the same doors, counters and parking bays that are actually rendered.
const shops = createShops()
const navigation = () => new Navigation([...shops.obstacles, ...parking])
const fresh = () => new Session(initial(), navigation())

function walkTo(sim: Session, point: Point) {
  assert.ok(sim.go(point))
  for (let frame = 0; frame < 240 && sim.player.walking; frame++) {
    const { x, z } = sim.player
    sim.advance(0.05)
    assert.ok(sim.nav.clear({ x, z }, sim.player), 'Traseul intersectează un obstacol')
    assert.ok(distance(sim.player, { x, z }) <= 0.2, 'Salt neașteptat în deplasare')
  }
  assert.ok(distance(sim.player, point) < 0.002)
}

test('V5 · circuitul MIEZ → Zori → Forma → MIEZ traversează ușile și permite activități în fiecare spațiu', () => {
  const sim = fresh()
  assert.ok(inside(sim.player))
  walkTo(sim, destinations.cafe)
  assert.equal(roomAt(sim.player), 'cafe')
  assert.ok(sim.handle({ type: 'leaseCafe' }).ok)
  assert.ok(sim.handle({ type: 'coffee' }).ok)
  assert.equal(sim.g.cafe.sold, 1)
  walkTo(sim, destinations.showroom)
  assert.equal(roomAt(sim.player), 'showroom')
  assert.ok(sim.handle({ type: 'furniture', item: 'table', slot: 2 }).ok)
  walkTo(sim, posts.storage)
  assert.ok(inside(sim.player))
  assert.equal(roomAt(sim.player), null)
  assert.ok(sim.dispatch({ action: 'mix', product: 0 }))
  sim.advance(6)
  assert.equal(sim.g.dough[0], 1)
  assert.equal(Session.load(sim.save(), navigation()).save(), sim.save())
})

test('V5 · camera decupează peretele dinspre privitor și păstrează podeaua în ambele magazine', () => {
  for (const [kind, name] of [
    ['cafe', 'Zori'],
    ['showroom', 'Forma'],
  ] as const) {
    const shop = shops.group.getObjectByName(name)!
    const center = destinations[kind]
    for (const [dx, dz, hidden, opposite] of [
      [7, 0, 'east', 'west'],
      [-7, 0, 'west', 'east'],
      [0, -7, 'back', 'front'],
    ] as const) {
      shops.update(0.6, kind, new Vector3(center.x + dx, 4, center.z + dz))
      assert.ok(shop.visible && shop.getObjectByName('floor')!.visible)
      assert.equal(shop.getObjectByName(hidden)!.visible, false)
      if (dx) assert.ok(shop.getObjectByName(opposite)!.visible)
      assert.equal(shop.getObjectByName('front')!.visible, false)
    }
    shops.update(0, null, new Vector3(center.x, 4, 9), 0, { x: center.x, z: 6 })
    for (const layer of ['east', 'west', 'front', 'back'])
      assert.ok(shop.getObjectByName(layer)!.visible)
  }
})

test('V5 · toate trecerile respectă semaforul în ambele sensuri, inclusiv după reluare', () => {
  for (const x of crossings) {
    let sim = fresh()
    if (x > 24) Object.assign(sim.player, { x, z: 6.5 }) // test each east crosswalk, avoiding a shorter route via the preceding one
    const traffic = new Traffic()
    for (const z of [16.9, 6.5]) {
      const goal = { x, z }
      if (z < 8) sim.advance(24 - sim.g.time) // start the return at the next red for pedestrians
      assert.ok(sim.go(goal))
      let stops = 0,
        entered = false
      for (let i = 0; i < 600 && sim.player.walking; i++) {
        if (sim.waiting && !stops) {
          const raw = sim.save()
          sim = Session.load(raw, navigation())
          assert.equal(sim.save(), raw)
          assert.ok(sim.waiting)
        }
        const wasWaiting = sim.waiting,
          { x: px, z: pz } = sim.player,
          t = sim.g.time
        sim.advance(0.05)
        if (wasWaiting) {
          stops++
          assert.equal(distance(sim.player, { x: px, z: pz }), 0)
          assert.equal(sim.player.motion, 'idle')
        }
        traffic.update(sim.g.time, [sim.player])
        if (sim.player.z > 8 && sim.player.z < 14) {
          if (!entered) assert.ok(walkSignal(t))
          entered = true
          assert.ok(Math.abs(sim.player.x - x) < 1.13)
          for (const car of traffic.cars)
            if (Math.abs(car.z - sim.player.z) < 1.1) assert.ok(Math.abs(car.x - sim.player.x) > 2.35)
        }
      }
      assert.ok(stops > 0 && entered && distance(sim.player, goal) < 0.002)
    }
  }
})

test('V5 · o atingere pe carosabil fixează destinația pe trotuar', () => {
  const sim = fresh()
  assert.ok(!sim.nav.clear({ x: 8, z: 6.5 }, { x: 8, z: 17 }))
  for (const z of [9.53, 12.47]) {
    assert.ok(sim.go({ x: 3, z }))
    const target = sim.player.path.at(-1)!
    assert.ok(z < 11 ? target.z < 7.8 : target.z > 14.2)
  }
})

test('V5 · mobilierul deviază mersul, refuză amplasarea peste jucător și se mută fără cost dublu', () => {
  const sim = fresh()
  const furniture = createFurnishings()
  const shelf = furniture.group.getObjectByName('shelf')!
  walkTo(sim, slots[2])
  assert.ok(sim.go(slots[0]))
  assert.ok(sim.nav.clear(sim.player, slots[0]))
  const cash = sim.g.cash
  const place = (slot: number) => sim.handle({ type: 'furniture', item: 'shelf', slot })
  assert.ok(place(1).ok)
  assert.ok(!sim.nav.clear(sim.player, slots[0]))
  assert.ok(sim.player.path.length > 1)
  const resumed = Session.load(sim.save(), navigation())
  assert.equal(sim.save(), resumed.save())
  assert.equal(resumed.nav.open(slots[1]), false)
  resumed.advance(6)
  sim.advance(6)
  assert.equal(sim.save(), resumed.save())
  assert.ok(distance(sim.player, slots[0]) < 0.002)
  const before = sim.save()
  assert.equal(place(0).ok, false)
  assert.equal(sim.save(), before)
  assert.ok(place(2).ok)
  furniture.update(sim.g)
  assert.ok(shelf.visible && distance(shelf.position, slots[2]) < 0.001)
  assert.ok(sim.nav.open(slots[1]) && !sim.nav.open(slots[2]))
  assert.equal(sim.g.cash, cash - furnitureCosts.shelf)
  assert.ok(sim.handle({ type: 'furniture', item: null, slot: 2 }).ok)
  furniture.update(sim.g)
  assert.equal(shelf.visible, false)
  assert.ok(sim.nav.open(slots[2]))
})

test('V5 · migrarea unei sesiuni reale V3 păstrează traseul, încasările și comanda în curs', () => {
  const previous = new Session3(initial3(), new Navigation3())
  for (const action of ['mix', 'bake', 'serve'] as const) {
    assert.ok(previous.dispatch({ action, product: 0 }))
    previous.advance(6)
  }
  assert.equal(previous.g.sold, 1)
  assert.ok(previous.dispatch({ action: 'mix', product: 0 }))
  previous.advance(0.2)
  assert.ok(previous.player.walking)
  const raw = previous.save()
  const sim = Session.load(raw, navigation())
  assert.equal(sim.g.cash, previous.g.cash)
  assert.equal(sim.g.sold, previous.g.sold)
  assert.deepEqual(sim.g.ledger, { ...previous.g.ledger, marketing: 0 })
  assert.deepEqual(sim.player.path, previous.player.path)
  assert.deepEqual(sim.player.job, previous.player.job)
  assert.equal(sim.g.cafe.status, 'closed')
  assert.equal(JSON.parse(JSON.parse(sim.save()).data).version, 5)
  sim.advance(6)
  assert.equal(sim.g.dough[0], 1)
  assert.equal(sim.g.sold, 1)
  assert.equal(previous.save(), raw)
  assert.equal(Session3.load(raw, new Navigation3()).save(), raw)
})
