import {delivery,marketToday,flowerShopPrice,dayLength} from './market.ts'
import type { Game, Job, Result } from './business.ts'
import { slots, Navigation, posts, shopBounds, type Point } from './nav.ts'
export const hubs = { flora: { x: 36.5, z: 0 }, depot: { x: 52, z: 0 }, plaza: { x: 44, z: 5.6 } }
export function hubAt(p: Point) {
  return p.z <= 3.47 && p.z >= -4.9
    ? Math.abs(p.x - 36.5) < 3.85
      ? 'flora'
      : Math.abs(p.x - 52) < 3.85
        ? 'depot'
        : null
    : null
}
export const cargo = ['bakery', 'cafe', 'flora']
export function expansion() {
  return {
    balance: 0,
    debt: 0,
    interest: 0,
    bag: [] as number[],
    cart: false,
    lessons: [[], [], []] as Job[][],
    spots: slots.map((p) => ({ ...p, r: 0 })),
    flora: {
      status: 0,
      stock: [0, 0, 0],
      draft: [] as number[],
      delay: 0,
      order: [0, 1, 2],
      left: 50,
      sold: 0,
      lost: 0,
      income: 0,
      cost: 0,
      staff: false,
      payroll: 0,
      cool: false,
      work: 0,
      waste: 0,
    },
    tier: 0,
  }
}
export const flowerPrice = (g: Game) =>
  18 + 2 * g.plus.flora.order.length + Math.floor(g.reputation / 30)
function next(g: Game) {
  const f = g.plus.flora,
    n = f.sold + f.lost
  f.draft = []
  f.work = 0
  f.order = Array.from(
    { length: 3 + Number(n % 3 === 1) + Number(n % 5 === 2) },
    (_, i) => (i * i + n + i * n + Math.floor(n / 4)) % 3,
  )
  f.left = 42 + ((n * 7) % 16)
}
function sell(g: Game) {
  const f = g.plus.flora,
    p = flowerPrice(g)
  for (const i of f.order) f.stock[i]--
  f.sold++
  f.income += p
  g.cash += p
  g.ledger.revenue += p
  g.reputation = Math.min(100, g.reputation + 1)
  next(g)
  f.delay = Math.round((70 + ((f.sold * 13) % 40))*100/marketToday(g).demand[2])
}
function pay(
  g: Game,
  n: number,
  kind: 'wages' | 'rent' | 'materials' | 'investment' | 'utilities',
  floral = false,
) {
  g.cash -= n
  g.ledger[kind] += n
  if (floral) g.plus.flora.cost += n
}
function supply(g: Game,cost=25) {
  pay(g, cost, 'materials', true)
  g.plus.flora.stock = g.plus.flora.stock.map((n) => n + 4)
}
export function advanceBusiness(g: Game) {
  const a = g.plus,
    f = a.flora
  if (g.time % dayLength === 0) {
    const interest = Math.ceil(a.debt * 0.03)
    if (interest) {
      g.cash -= interest
      a.interest += interest
    }
    if (f.status) {
      if (f.status === 1) pay(g, 14, 'rent', true)

      if (f.cool) pay(g, 3, 'utilities', true)
      if (!f.cool || g.time % (dayLength*3) === 0)
        f.stock = f.stock.map((n) => {
          const lost = Math.ceil(n / 4)
          f.waste += lost
          return n - lost
        })
    }
  }
  if (!f.status) return
  // Accrue per tenth like the barista. Ending a shift does not erase earned pay.
  if (f.staff) {
    f.payroll += 32
    if (f.payroll >= dayLength*10) {
      f.payroll -= dayLength*10
      pay(g, 1, 'wages', true)
    }
  }
  if(g.autoSupply&&Math.min(...f.stock)<3){const cost=delivery(g,2,25);if(g.cash>=cost)supply(g,cost)}
  if (f.delay > 0) {
    f.delay--
    return
  }
  f.left = Math.round(f.left * 10 - 1) / 10
  if (!f.left) {
    f.lost++
    next(g)
    return
  }
  if (
    f.staff &&
    !f.draft.length &&
    f.order.every((i) => f.stock[i] >= f.order.filter((j) => i === j).length)
  ) {
    f.work = Math.min(220, f.work + 1)
    if (f.work >= Math.max(90, 220 - f.sold * 3)) sell(g)
  }
}
export function blocks(g: Game) {
  return g.plus.spots.flatMap(({ x, z, r }, i) => {
    const kind = g.furniture[i]
    if (!kind) return []
    const w = kind === 'table' ? 0.92 : kind === 'shelf' ? 0.52 : 0.68,
      d = kind === 'shelf' ? 0.98 : w
    return [{ x, z, w: r % 2 ? d : w, d: r % 2 ? w : d }]
  })
}
export function layoutOK(g: Game, people: Point[] = []) {
  const all = blocks(g)
  if (!all.length) return true
  for (const [i, b] of all.entries()) {
    if (Math.abs(b.x) + b.w / 2 > 4.88 || Math.abs(b.z) + b.d / 2 > 3.86) return false
    if (
      [...shopBounds, ...all.slice(0, i)].some(
        (q) =>
          Math.abs(q.x - b.x) < (q.w + b.w) / 2 + 0.04 &&
          Math.abs(q.z - b.z) < (q.d + b.d) / 2 + 0.04,
      )
    )
      return false
  }
  const nav = new Navigation(all),
    door = { x: 3, z: 4.5 }
  return [
    ...people,
    ...Object.values(posts),
    { x: 0.35, z: -0.08 },
    { x: -3.17, z: -2.2 },
    { x: 1.97, z: -1.6 },
    ...Array.from({ length: 4 }, (_, i) => ({ x: 1.22 - i * 1.02, z: 3.03 })),
  ].every(
    (p) =>
      nav.open(p) &&
      (!people.includes(p) || (Math.abs(p.x) < 5 && Math.abs(p.z) < 4)
        ? nav.path(door, p).length > 0
        : true),
  )
}
export function checkExpansion(g: Game) {
  const a = g.plus,
    f = a.flora
  const count = (n: number) => Number.isSafeInteger(n) && n >= 0
  const series = (l: number[]) => Array.isArray(l) && l.every((i) => count(i) && i < 3)
  return (
    [
      a.balance,
      a.debt,
      a.interest,
      a.tier,
      f.sold,
      f.lost,
      f.cost,
      f.income,
      f.waste,
      f.work,
      f.delay,
      f.payroll,
      f.status,
      ...f.stock,
    ].every(count) &&
    a.debt <= 400 &&
    a.tier <= 4 &&
    f.status <= 2 &&
    f.stock.length === 3 &&
    series(f.order) &&
    f.order.length >= 3 &&
    f.order.length <= 5 &&
    series(f.draft) &&
    f.draft.length <= f.order.length &&
    f.left > 0 &&
    f.left <= 60 &&
    Number.isInteger(f.left * 10) &&
    f.delay <= 156 &&
    f.payroll < 1800 &&
    f.work <= 220 &&
    [a.cart, f.staff, f.cool].every((v) => typeof v === 'boolean') &&
    series(a.bag) &&
    a.bag.length <= (a.cart ? 3 : 1) &&
    a.lessons.length === 3 &&
    a.lessons.every(
      (list) =>
        Array.isArray(list) &&
        list.length <= 6 &&
        list.every(
          (j) => ['mix', 'bake', 'serve'].includes(j.action) && count(j.product) && j.product < 6,
        ),
    ) &&
    a.spots.length === 3 &&
    a.spots.every((p) => Number.isFinite(p.x) && Number.isFinite(p.z) && count(p.r) && p.r < 4) &&
    layoutOK(g)
  )
}
export function enterprise(g: Game, action: string): Result {
  const a = g.plus,
    f = a.flora,
    [key, raw, worker] = action.split(':'),
    i = Number(raw)
  const no = (message = 'Fonduri insuficiente.') => ({ ok: false, message })
  const ok = (message = 'Operație efectuată.') => ({ ok: true, message })
  const valid = Number.isInteger(i) && i >= 0 && i <= 2
  switch (key) {
    case 'deposit':
    case 'withdraw':
    case 'borrow':
    case 'repay': {
      if (![10, 50, 100].includes(i)) return no('Sumă invalidă.')
      if (key === 'deposit') {
        if (g.cash < i) return no()
        g.cash -= i
        a.balance += i
      }
      if (key === 'withdraw') {
        if (a.balance < i) return no()
        a.balance -= i
        g.cash += i
      }
      if (key === 'borrow') {
        if (i + a.debt > 400) return no('Limita de credit este 400 lei.')
        g.cash += i
        a.debt += i
      }
      if (key === 'repay') {
        if (g.cash < i || a.debt < i) return no()
        g.cash -= i
        a.debt -= i
      }
      return ok()
    }
    case 'cart':
      if (a.cart || g.cash < 60) return no()
      pay(g, 60, 'investment')
      a.cart = true
      return ok()
    case 'pickup': {
      if (!valid || a.bag.length >= (a.cart ? 3 : 1)) return no('Verifică inventarul.')
      const cost = [38, 13, 16][i]
      if (g.cash < cost) return no()
      pay(g, cost, 'materials', i === 2)
      if (i === 1) g.cafe.cost += cost
      a.bag.push(i)
      return ok('Marfă încărcată.')
    }
    case 'unload': {
      const ix = a.bag.indexOf(i)
      if (ix < 0 || (i === 2 && !f.status) || (i === 1 && g.cafe.status === 'closed'))
        return no('Verifică inventarul.')
      if (!i) g.ingredients = g.ingredients.map((n, k) => n + [24, 16, 12, 10][k])
      if (i === 1) g.cafe.beans += 10
      if (i === 2) f.stock = f.stock.map((n) => n + 4)
      a.bag.splice(ix, 1)
      return ok('Marfă livrată.')
    }
    case 'lesson':
      if (!valid || !g.demo.length) return no('Înregistrează o demonstrație.')
      a.lessons[i] = g.demo.map((j) => ({ ...j }))
      return ok()
    case 'teach': {
      const w = g.workers[Number(worker)]
      if (
        !valid ||
        !['1', '2'].includes(worker) ||
        !w?.hired ||
        g.tasks[Number(worker)] ||
        !a.lessons[i].length
      )
        return no('Verifică echipa și demonstrația.')
      w.routine = a.lessons[i].map((j) => ({ ...j }))
      w.cursor = 0
      w.role = 'repeat'
      return ok()
    }
    case 'claim': {
      const done = milestones(g)[a.tier]
      if (!done?.ready) return no('Obiectiv incomplet.')
      a.tier++
      g.cash += done.reward
      g.ledger.revenue += done.reward
      return ok()
    }
    case 'leaseFlora':
    case 'buyFlora': {
      const buy = key === 'buyFlora',
        cost = buy ? flowerShopPrice : 75
      if (f.status === 2 || (f.status && !buy) || g.cash < cost) return no()
      pay(g, cost, 'investment')
      if (!f.status) f.stock = [5, 5, 5]
      f.status = buy ? 2 : 1
      return ok()
    }
  }
  if (!f.status) return no('Deschide florăria.')
  if (key === 'flowers') {
    if (g.cash < 25) return no()
    supply(g)
    return ok()
  }
  if (key === 'cooler') {
    if (f.cool || g.cash < 85) return no()
    pay(g, 85, 'investment')
    f.cool = true
    return ok()
  }
  if (key === 'florist') {
    f.staff = !f.staff
    f.work = 0
    return ok()
  }
  if (f.delay) return no('Așteaptă următoarea comandă.')
  if (key === 'stem' && valid && f.draft.length < f.order.length) {
    if (f.stock[i] <= f.draft.filter((x) => x === i).length) return no('Stoc insuficient.')
    f.draft.push(i)
    return ok('Floare aleasă.')
  }
  if (key === 'undo') {
    f.draft.pop()
    return ok()
  }
  if (key === 'tie') {
    if (
      f.order.join() !== f.draft.join() ||
      f.order.some((i) => f.stock[i] < f.order.filter((j) => i === j).length)
    )
      return no('Verifică ordinea și stocul.')
    sell(g)
    return ok('Buchet vândut.')
  }
  return no('Acțiune indisponibilă.')
}
export const milestones = (g: Game) => [
  { label: 'Vinde 5 produse la Miez', ready: g.sold >= 5, reward: 35 },
  {
    label: 'Servește 10 cafele și 5 buchete',
    ready: g.cafe.sold >= 10 && g.plus.flora.sold >= 5,
    reward: 95,
  },
  {
    label: 'Cumpără cele trei spații',
    ready: g.owned && g.cafe.status === 'owned' && g.plus.flora.status === 2,
    reward: 250,
  },
  {
    label: 'Câștigă 5 parteneriate și rambursează creditul',
    ready: g.honors >= 5 && !g.plus.debt,
    reward: 500,
  },
]
