import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Budget, detailBand } from '../src/v5/quality.ts'
test('V5 · hysteresis, schimbare după ferestre complete și profile manuale fixe', () => {
  assert.deepEqual(
    [22, 24.5, 21, 43, 40, 36, 18].reduce<number[]>(
      (a, n) => [...a, detailBand(a.at(-1) ?? 0, n)],
      [],
    ),
    [0, 1, 1, 2, 2, 1, 0],
  )
  const b = new Budget()
  for (let i = 0; i < 60; i++) b.observe(35)
  assert.equal(b.scale, 1)
  for (let i = 0; i < 450; i++) b.observe(35)
  assert.ok(b.low)
  assert.equal(b.scale, 0.7)
  for (let i = 0; i < 3500; i++) b.observe(16)
  assert.ok(!b.low && b.scale > 0.99)
  b.set('high')
  for (let i = 0; i < 1500; i++) b.observe(65)
  assert.equal(b.scale, 1)
  assert.ok(!b.low)
})
