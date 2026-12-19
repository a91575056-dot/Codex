import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Navigation, posts, distance } from '../src/v3/nav.ts'
const nav = new Navigation()
test('Traseele interioare ocolesc mesele și ajung la toate posturile', () => {
  for (const from of Object.values(posts))
    for (const to of Object.values(posts)) {
      const route = nav.path(from, to)
      assert.ok(route.length > 0 && distance(route.at(-1)!, to) < 0.05)
      let pt = { x: from.x, z: from.z }
      for (const p of route) {
        assert.ok(nav.clear(pt, p))
        pt = p
      }
    }
})
test('Drumul spre cartier traversează deschiderea ușii', () => {
  const route = nav.path(posts.mix, { x: -3, z: 7 })
  let p = { x: posts.mix.x, z: posts.mix.z },
    door = false
  for (const q of route) {
    if (p.z <= 4 && q.z > 4) {
      const x = p.x + ((q.x - p.x) * (4 - p.z)) / (q.z - p.z)
      assert.ok(x > 2.15 && x < 3.84)
      door = true
    }
    p = q
  }
  assert.ok(door)
})
test('Un trecător deviază drumul, un punct pe tejghea este proiectat pe podea', () => {
  const a = { x: 2, z: 1 },
    b = { x: 4, z: 1 }
  assert.ok(nav.path(a, b, [{ x: 3, z: 1 }]).length > 1)
  assert.ok(nav.open(nav.path(a, { x: 0, z: 1.9 }).at(-1)!))
})

test('Verificarea traseului detectează și un colț de celulă atins lângă ușă', () => {
  const a = { x: 3, z: 4.25 },
    b = { x: -5, z: 5.75 }
  assert.equal(nav.clear(a, b), false)
  const route = nav.path(a, b)
  assert.ok(route.length > 1)
  let previous = a
  for (const next of route) {
    assert.ok(nav.clear(previous, next))
    previous = next
  }
})
