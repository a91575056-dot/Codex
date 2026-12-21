import { blocks, hubAt, layoutOK } from './enterprise.ts'
import { roomAt } from './shops.ts'
// Movement and work arbitration have no dependency on Three.js or elapsed frames.
import {
  type Game,
  type Job,
  type Command,
  command,
  canWork,
  nextJob,
  onDuty,
  tick,
  products,
  encode,
  decode,
} from './business.ts'
import { type Point, Navigation, posts, inside, distance, waitToCross, slots } from './nav.ts'
export type Motion = 'idle' | 'walk' | 'run' | 'turn' | 'mix' | 'bake' | 'serve'
const homes = [
  { x: 0.35, z: -0.08 },
  { x: -3.17, z: -2.2 },
  { x: 1.97, z: -1.6 },
]
export class Walker implements Point {
  x: number
  z: number
  yaw = 0
  facing = 0
  motion: Motion = 'idle'
  path: Point[] = []
  speed = 1.65
  job: Job | null = null
  constructor(p: Point) {
    this.x = p.x
    this.z = p.z
  }
  get walking() {
    return this.path.length > 0
  }
  move(dt: number) {
    this.motion = 'idle'
    const q = this.path[0]
    if (q) {
      const d = distance(this, q)
      if (d > 0.001) this.facing = Math.atan2(q.x - this.x, q.z - this.z)
      const r = Math.min(d, this.speed * dt) / (d || 1)
      this.x += (q.x - this.x) * r
      this.z += (q.z - this.z) * r
      if (d <= this.speed * dt + 0.001) this.path.shift()
      this.motion = this.speed > 2.3 ? 'run' : 'walk'
    }
    const difference = this.facing - this.yaw
    const dy = Math.atan2(Math.sin(difference), Math.cos(difference))
    if (Math.abs(dy) > 0.72) this.motion = 'turn'
    this.yaw += dy * Math.min(1, dt * 12)
  }
}
export interface Guest {
  id: number
  body: Walker
  index: number
  leaving: boolean
}
export type Signal = 'walk' | 'mix' | 'bake' | 'serve' | 'sale' | 'error' | 'notice' | 'customer'
const arrival = (i: number) => ({ x: 1.22 - i * 1.02, z: 3.03 })
// Adjacent standing spots on the same bench, never a second production slot.
const alternate = {
  mix: { x: -0.96, z: 0.12 },
  bake: { x: -0.43, z: -2.31 },
  serve: { x: 0.62, z: 0.96 },
}
const atPost = (p: Point, action: Job['action']) =>
  distance(p, posts[action]) < 0.001 || distance(p, alternate[action]) < 0.001
interface Routes {
  version: 1
  employees: Walker[]
  guests: Guest[]
  buffer: number
  planIn: number
}
const motions: Motion[] = ['idle', 'walk', 'run', 'turn', 'mix', 'bake', 'serve']

// Rehydrate data, never instance methods or extra command fields from storage.
function restoreWalker(p: Walker, nav: Navigation): Walker | null {
  if (
    !nav.open(p) ||
    !Number.isFinite(p.yaw) ||
    !Number.isFinite(p.facing) ||
    !motions.includes(p.motion) ||
    ![1.65, 1.86, 3.95].includes(p.speed) ||
    !Array.isArray(p.path) ||
    p.path.length > 256
  )
    return null
  const w = new Walker(p)
  w.yaw = p.yaw
  w.facing = p.facing
  w.motion = p.motion
  w.speed = p.speed
  for (const q of p.path) {
    if (!nav.open(q) || !nav.clear(w.path.at(-1) ?? w, q)) return null
    w.path.push({ x: q.x, z: q.z })
  }
  if (p.job) {
    const { action, product } = p.job
    if (
      !['mix', 'bake', 'serve'].includes(action) ||
      !Number.isInteger(product) ||
      !products[product] ||
      (!w.walking && action !== 'serve') ||
      !atPost(w.path.at(-1) ?? w, action)
    )
      return null
    w.job = { action, product }
  }
  return w
}
export class Session {
  staff: Walker[] = homes.map((p) => new Walker(p))
  guests: Guest[] = []
  private planIn = 0
  private buffer = 0
  paused = false
  run = false
  onSignal: (type: Signal, text: string) => void = () => {}
  constructor(
    public g: Game,
    public nav: Navigation,
  ) {
    nav.furnish(g.furniture, blocks(g))
    this.restoreActors()
    this.syncGuests(true)
  }
  get waiting() {
    return waitToCross(this.player, this.player.path[0], this.g.time)
  }
  private restoreActors() {
    this.g.tasks.forEach((t, i) => {
      if (t) {
        const p = posts[t.action]
        this.staff[i] = new Walker(p)
        this.staff[i].yaw = this.staff[i].facing = p.yaw
      }
    })
  }
  private nearby(excluded: Walker) {
    return [
      ...this.staff.filter((_, i) => onDuty(this.g, i)),
      ...this.guests.map((q) => q.body),
    ].filter((b) => b !== excluded)
  }
  private to(actor: Walker, pt: Point, fast = false) {
    actor.path = this.nav.path(actor, pt, this.nearby(actor))
    actor.speed = fast ? 3.95 : 1.86
    return actor.walking
  }
  private toPost(actor: Walker, job: Job, fast = false) {
    const p = posts[job.action],
      side = alternate[job.action]
    const others = this.staff.filter((w, i) => w !== actor && onDuty(this.g, i))
    const space = (pt: Point) => Math.min(...others.map((w) => distance(pt, w.path.at(-1) ?? w)))
    const occupied = space(p) < 0.55 && space(side) > space(p) && this.nav.open(side)
    return this.to(actor, occupied ? side : p, fast)
  }
  go(p: Point) {
    if (this.paused || this.g.tasks[0]) return false
    const actor = this.staff[0]
    if (p.z > 7.85 && p.z < 14.15) p = { x: p.x, z: p.z < 11 ? 7.56 : 14.44 }
    actor.job = null
    return this.to(actor, p, this.run || distance(p, actor) > 6)
  }
  get player() {
    return this.staff[0]
  }
  get outside() {
    return !inside(this.player)
  }
  dispatch(job: Job) {
    if (this.paused) return false
    const check = canWork(this.g, job, 0)
    if (!check.ok) {
      this.onSignal('error', check.message)
      return false
    }
    this.player.job = job
    if (!this.toPost(this.player, job, this.run || this.outside)) {
      this.player.job = null
      this.onSignal('error', 'Nu găsesc drumul la post.')
      return false
    }
    // A player's explicit instruction supersedes travel, never work in progress.
    this.staff.forEach((actor, i) => {
      if (i > 0 && actor.job?.action === job.action) {
        actor.job = null
        this.to(actor, homes[i])
      }
    })
    this.onSignal('walk', '')
    return true
  }
  handle(c: Exclude<Command, { type: 'work' }>) {
    const reject = (message: string) => {
      this.onSignal('error', message)
      return { ok: false, message }
    }
    if (c.type === 'enterprise') {
      const [key, raw] = c.action.split(':')
      const place = inside(this.player) ? 'bakery' : (roomAt(this.player) ?? hubAt(this.player))
      const needed =
        key === 'pickup'
          ? 'depot'
          : key === 'unload'
            ? ['bakery', 'cafe', 'flora'][Number(raw)]
            : ['tie', 'undo', 'stem'].includes(key)
              ? 'flora'
              : null
      if (needed && needed !== place) return reject('Mergi întâi la destinație.')
    }
    const moving = c.type === 'furniture' || c.type === 'place'
    if (moving) {
      const trial = structuredClone(this.g)
      if (
        command(trial, c).ok &&
        !layoutOK(trial, [...this.staff, ...this.guests.map((q) => q.body)])
      )
        return reject('Eliberează locul înainte de a amplasa piesa.')
    }
    const r = command(this.g, c)
    if (r.ok && c.type === 'enterprise' && c.action.startsWith('teach:')) {
      const w = this.staff[Number(c.action.split(':')[2])]
      w.path = []
      w.job = null
    }
    if (r.ok && moving) {
      this.nav.furnish(this.g.furniture, blocks(this.g))
      for (const w of [...this.staff, ...this.guests.map((q) => q.body)]) {
        const target = w.path.at(-1)
        if (target) this.to(w, target, w.speed > 2.3)
      }
    }
    if (r.ok && 'worker' in c) {
      const w = this.staff[c.worker]
      w.path = []
      w.job = null
      if (c.type === 'hire' || c.type === 'dismiss')
        this.staff[c.worker] = new Walker(homes[c.worker])
    }
    this.onSignal(r.ok ? 'notice' : 'error', r.message)
    return r
  }
  private syncGuests(first = false) {
    const orders = this.g.customers
    for (const guest of this.guests) {
      if (guest.leaving) continue
      const index = orders.findIndex((c) => c.id === guest.id)
      if (index < 0) {
        guest.leaving = true
        this.to(guest.body, { x: guest.id % 2 ? -14 : 14, z: 6.62 })
      } else if (index !== guest.index) {
        guest.index = index
        this.to(guest.body, arrival(index))
      }
    }
    orders.forEach((c, index) => {
      if (this.guests.some((q) => q.id === c.id)) return
      const body = new Walker(first ? arrival(index) : { x: 3, z: 6.45 })
      body.facing = body.yaw = Math.PI
      this.guests.push({ id: c.id, index, leaving: false, body })
      if (!first) {
        this.to(body, arrival(index))
        this.onSignal('customer', products[c.product].name)
      }
    })
  }
  private assignStaff() {
    const g = this.g
    for (let i = 1; i < 3; i++) {
      const actor = this.staff[i]
      if (!onDuty(g, i) || actor.job || g.tasks[i]) continue
      const job = nextJob(g, i)
      if (job && !this.staff.some((s) => s.job?.action === job.action)) {
        if (this.toPost(actor, job)) actor.job = job
      } else if (!actor.walking && distance(actor, homes[i]) > 0.2) {
        this.to(actor, homes[i])
      }
    }
  }
  private step() {
    const dt = 0.05,
      g = this.g
    this.planIn -= dt
    if (this.planIn <= 0) {
      this.assignStaff()
      this.planIn = 0.35
    }
    this.staff.forEach((actor, i) => {
      if (i > 0 && !onDuty(g, i)) {
        if (actor.walking || actor.job) {
          actor.path = []
          actor.job = null
        }
        return
      }
      if (waitToCross(actor, actor.path[0], g.time)) {
        actor.motion = 'idle'
        return
      }
      actor.move(dt)
      if (!actor.walking && actor.job) {
        const job = actor.job
        // Stock may already be on display when a customer enters from the
        // street. Wait for them at the counter before taking payment.
        if (job.action === 'serve') {
          const client = g.customers.find((c) => c.product === job.product)
          const guest = this.guests.find((q) => q.id === client?.id)
          if (guest?.body.walking) {
            actor.facing = posts.serve.yaw
            return
          }
        }
        actor.job = null
        const check = command(g, {
          type: 'work',
          worker: i,
          action: job.action,
          product: job.product,
        })
        if (!check.ok) {
          if (i === 0) this.onSignal('error', check.message)
        } else this.onSignal(job.action, products[job.product].name)
      }
      const task = g.tasks[i]
      if (task) {
        actor.facing = posts[task.action].yaw
        if (actor.motion !== 'turn') actor.motion = task.action
      }
    })
    const income = g.ledger.revenue,
      serial = g.serial,
      count = g.customers.length,
      lost = g.lost
    const planActive = g.plan?.left
    tick(g, dt)
    if (g.ledger.revenue !== income) this.onSignal('sale', '+' + (g.ledger.revenue - income) + ' lei')
    if (g.lost !== lost) this.onSignal('notice', 'Un client a plecat fără comandă.')
    if (planActive && !g.plan?.left)
      this.onSignal(
        'notice',
        g.plan?.won ? 'Obiectiv îndeplinit · bonus încasat!' : 'Parteneriat încheiat · vezi Afacere',
      )
    if (g.serial !== serial || count !== g.customers.length) this.syncGuests()
    for (const guest of this.guests) {
      if (!guest.body.walking) guest.body.facing = Math.PI
      guest.body.move(dt)
    }
    this.guests = this.guests.filter((q) => !q.leaving || q.body.walking)
  }
  advance(dt: number) {
    if (this.paused || !Number.isFinite(dt) || dt <= 0) return
    this.buffer += dt
    while (this.buffer >= 0.05 - 1e-8) {
      this.step()
      this.buffer -= 0.05
    }
  }
  save() {
    const routes: Routes = {
      version: 1,
      employees: this.staff.slice(1),
      guests: this.guests,
      planIn: this.planIn,
      buffer: this.buffer,
    }
    return JSON.stringify({
      data: encode(this.g),
      player: { ...this.player, target: this.player.path.at(-1) },
      run: this.run,
      routes,
    })
  }
  private restoreRoutes(player: Walker, r: Routes) {
    if (
      r?.version !== 1 ||
      !Array.isArray(r.employees) ||
      r.employees.length !== this.staff.length - 1 ||
      !Array.isArray(r.guests) ||
      r.guests.length > 24 ||
      !Number.isFinite(r.buffer) ||
      r.buffer < -1e-8 ||
      r.buffer >= 0.05 ||
      !Number.isFinite(r.planIn) ||
      r.planIn < 0 ||
      r.planIn > 0.35
    )
      return
    const staff: Walker[] = [],
      guests: Guest[] = []
    for (const [i, p] of [player, ...r.employees].entries()) {
      const actor = restoreWalker(p, this.nav),
        task = this.g.tasks[i]
      if (!actor || (task && (actor.walking || !atPost(actor, task.action)))) return
      staff.push(actor)
    }
    for (const q of r.guests) {
      if (
        !q ||
        !Number.isSafeInteger(q.id) ||
        q.id < 1 ||
        q.id > this.g.serial ||
        guests.some((t) => t.id === q.id) ||
        typeof q.leaving !== 'boolean' ||
        !Number.isInteger(q.index) ||
        q.index < 0 ||
        q.index >= 4
      )
        return
      const index = this.g.customers.findIndex((c) => c.id === q.id)
      if (index !== (q.leaving ? -1 : q.index)) return
      const body = restoreWalker(q.body, this.nav)
      if (!body || body.job) return
      guests.push({ id: q.id, index: q.index, leaving: q.leaving, body })
    }
    if (guests.filter((q) => !q.leaving).length !== this.g.customers.length) return
    this.guests = guests
    this.staff = staff
    this.planIn = r.planIn
    this.buffer = r.buffer
  }
  static load(raw: string | null, nav: Navigation) {
    try {
      const data = JSON.parse(raw || '{}') ?? {}
      const s = new Session(decode(data.data || null), nav),
        p = data.player
      s.run = data.run === true
      if (data.routes) {
        s.restoreRoutes(p, data.routes)
        return s
      }
      // Compatibility with early V3 drafts which saved only the destination.
      if (p && nav.open(p) && Number.isFinite(p.yaw) && !s.g.tasks[0]) {
        s.player.x = p.x
        s.player.z = p.z
        s.player.yaw = s.player.facing = p.yaw
        if (p.job && canWork(s.g, p.job).ok) s.dispatch(p.job)
        else if (p.target && nav.open(p.target)) s.go(p.target)
      }
      return s
    } catch {
      return new Session(decode(null), nav)
    }
  }
}
