// A reproducible management run. No client graphics and no random reseeding.
import { Session } from '../src/v5/session.ts'
import { Navigation } from '../src/v5/nav.ts'
import { createShops } from '../src/v5/shops.ts'
import { parking } from '../src/v5/traffic.ts'
import { initial, profit } from '../src/v5/business.ts'
import { milestones } from '../src/v5/enterprise.ts'
import { strict as assert } from 'node:assert'
const obstacles = [...createShops().obstacles, ...parking]
const nav = () => new Navigation(obstacles)
for (const mode of ['bakery', 'network']) {
  let s = new Session(initial(), nav())
  const act = (c) => {
    const r = s.handle(typeof c === 'string' ? { type: 'enterprise', action: c } : c)
    assert.ok(r.ok, JSON.stringify(c) + ' ' + r.message)
  }
  act({ type: 'hire', worker: 1 })
  act({ type: 'role', worker: 1, role: 'all' })
  act({ type: 'autoSupply' })
  if (mode === 'network') {
    act('borrow:100')
    act({ type: 'leaseCafe' })
    act({ type: 'barista' })
    act('leaseFlora')
    act('florist')
  }
  for (let t = 30; t <= 7200; t += 30) {
    s.advance(30)
    const g = s.g
    if (milestones(g)[g.plus.tier]?.ready) act('claim')
    if (g.plus.debt && g.cash >= 200) act('repay:100')
    if (!g.owned && g.cash > 520) act({ type: 'own' })
    if (g.cafe.status === 'rent' && g.cash > 580) act({ type: 'buyCafe' })
    if (g.plus.flora.status === 1 && g.cash > 640) act('buyFlora')
    if (t % 180 === 0) {
      const raw = s.save()
      s = Session.load(raw, nav())
      assert.deepEqual(s.g, g)
    }
    if ([300, 1800, 3600, 7200].includes(t))
      console.log(
        mode,
        t,
        JSON.stringify({
          sold: g.sold,
          coffees: g.cafe.sold,
          bouquets: g.plus.flora.sold,
          profit: profit(g),
          cash: g.cash,
          debt: g.plus.debt,
          owned: [g.owned, g.cafe.status === 'owned', g.plus.flora.status === 2],
        }),
      )
  }
}
