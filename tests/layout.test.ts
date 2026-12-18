import assert from 'node:assert/strict'
import { test } from 'node:test'
import { layout } from '../src/layout.ts'
import { decode } from '../src/save.ts'

test('Salvarea V1 din timpul turei păstrează pasul Mirei, bilanțul și stocul', () => {
  // Frozen V1 data, independent of the current encoder.
  const raw =
    '{"version":1,"game":{"phase":"shift","demand":3,"mode":"record","dough":1,"bread":0,"sold":1,"step":3,"history":["mix","bake","sell"],"routine":["mix","bake"],"cursor":1,"inputs":["wait","wait","sell"],"cash":31,"revenue":12,"costs":5,"round":1,"best":{"2":0,"3":0}}}'
  assert.deepEqual(decode(raw), JSON.parse(raw).game)
})
test('În portret, posturile rămân în zona vizibilă între inventar și copertină', () => {
  for (const [w, h] of [
    [320, 568],
    [375, 667],
    [393, 852],
    [768, 1024],
    [820, 1180],
    [1024, 1366],
    [390, 685],
  ]) {
    const { u, bar, dock, wide } = layout(w, h)
    assert.equal(wide, false)
    const height = h - bar - dock
    const side = Math.max(w, height)
    assert.ok(height >= side * 0.8 && w >= side * 0.79)
    assert.ok(u > 0)
  }
})
test('În peisaj, brutăria și panoul umplu complet telefonul sau tableta', () => {
  for (const [w, h] of [
    [568, 320],
    [736, 414],
    [844, 390],
    [1024, 768],
    [1180, 820],
    [1366, 1024],
    [1440, 900],
  ]) {
    const { wide, panel, bar, dock } = layout(w, h)
    assert.ok(wide)
    assert.equal(bar + dock, h)
    assert.ok(panel >= 200 && panel <= 0.46 * w)
    assert.ok(w - panel >= 0.8 * h && w - panel <= 1.2 * h)
  }
})
