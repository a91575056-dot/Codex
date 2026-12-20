import test from 'node:test'
import assert from 'node:assert/strict'
import { Traffic, crossings, walkSignal, lightState, period } from '../src/v5/traffic.ts'
test('V5 · semafoarele țin trecerile libere și mașinile păstrează distanța', () => {
  const sim = new Traffic()
  for (let i = 0; i < period * 30 * 12; i++) {
    const t = i / 30
    sim.update(t, [])
    for (const car of sim.cars) {
      if (walkSignal(t)) {
        assert.equal(lightState(t), 'red')
        assert.ok(
          crossings.every((x) => Math.abs(x - car.x) > 3.45),
          'Trecere blocată la ' + t + ' s, x=' + car.x,
        )
      }
      for (const other of sim.cars)
        if (car.dir === other.dir && car !== other) assert.ok(Math.abs(car.x - other.x) > 5.13)
    }
  }
  for (const car of sim.cars) assert.ok(car.distance > 300)
})
test('V5 · șoferul cedează trecerea și pornește din nou după eliberarea carosabilului', () => {
  const sim = new Traffic()
  sim.update(4, [{ x: 2, z: 12.47 }])
  const driver = sim.cars[1]
  assert.ok(driver.x < -1 && driver.speed === 0)
  sim.update(8, [])
  assert.ok(driver.x > 2)
})
test('V5 · viteza randării nu schimbă circulația', () => {
  const one = new Traffic(),
    two = new Traffic()
  for (let i = 0; i <= 60 * 60; i++) one.update(i / 60, [])
  for (let i = 0; i <= 60 * 24; i++) two.update(i / 24, [])
  assert.deepEqual(one.cars, two.cars)
})
