// One game day lasts three minutes. Money is accounted for in whole lei.
export const dayLength = 180
export const hireCost = 25
export const ownershipCost = 420
export const rentPerDay = 18
export const maxLevel = 3
export const ingredients = ['Făină', 'Unt', 'Ouă', 'Ciocolată']
export const products = [
  { name: 'Pâine cu maia', price: 10, recipe: [2, 0, 0, 0], mix: 2.4, bake: 3.6 },
  { name: 'Croissant', price: 13, recipe: [1, 2, 0, 0], mix: 3.4, bake: 2.8 },
  { name: 'Brioșă', price: 12, recipe: [1, 1, 1, 0], mix: 2.6, bake: 3.2 },
  { name: 'Baghetă', price: 8, recipe: [1, 0, 0, 0], mix: 1.9, bake: 3.0 },
  { name: 'Pain au chocolat', price: 17, recipe: [1, 2, 0, 1], mix: 3.5, bake: 3.2 },
  { name: 'Brownie', price: 18, recipe: [1, 1, 2, 2], mix: 3.1, bake: 4.2 },
]
export const suppliers = [
  { name: 'Moara de cartier', cost: 14, pack: [16, 0, 0, 0] },
  { name: 'Ferma din deal', cost: 26, pack: [0, 10, 8, 4] },
  { name: 'Depozitul central', cost: 56, pack: [24, 16, 12, 10] },
]
export type Action = 'mix' | 'bake' | 'serve'
export type Role = 'baker' | 'clerk' | 'all' | 'repeat'
export type Job = { action: Action; product: number }
export type Task = Job & { left: number; duration: number; customer?: number }
export interface Worker {
  name: string
  hired: boolean
  skill: number
  wage: number
  role: Role
  routine: Job[]
  cursor: number
  completed: number
  payroll: number
}
export type Customer = {
  id: number
  product: number
  price: number
  patience: number
  maxPatience: number
}
export type Contract = {
  product: number
  qty: number
  reward: number
  accepted: boolean
  left: number
}
export interface Game {
  time: number
  cash: number
  sold: number
  reputation: number
  lost: number
  contracts: number
  owned: boolean
  ledger: {
    revenue: number
    materials: number
    rent: number
    wages: number
    utilities: number
    investment: number
  }
  ingredients: number[]
  prices: number[]
  dough: number[]
  stock: number[]
  workers: Worker[]
  tasks: (Task | null)[]
  customers: Customer[]
  contract: Contract
  demo: Job[]
  level: Record<Action, number>
  // The next deadline, fractional time and random stream travel with the save.
  nextArrival: number
  serial: number
  seed: number
  fraction: number
}
export type Command =
  | ({ type: 'work'; worker: number } & Job)
  | { type: 'hire' | 'dismiss' | 'train'; worker: number }
  | { type: 'role'; worker: number; role: Role }
  | { type: 'clear' | 'accept' | 'deliver' | 'own' }
  | { type: 'upgrade'; action: Action }
  | { type: 'price'; product: number; price: number }
  | { type: 'buy'; supplier: number }
export type Result = { ok: boolean; message: string }

const initialCash = 120
const actions: Action[] = ['mix', 'bake', 'serve']
const roles: Role[] = ['baker', 'clerk', 'all', 'repeat']
const success = (message: string): Result => ({ ok: true, message })
const fail = (message: string): Result => ({ ok: false, message })
const validProduct = (index: number) =>
  Number.isInteger(index) && index >= 0 && index < products.length
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
const tenth = (seconds: number) => Math.round(seconds * 10) / 10

function person(name: string, wage: number, role: Role, hired = false): Worker {
  return { name, hired, wage, role, skill: 1, completed: 0, payroll: 0, routine: [], cursor: 0 }
}

function offer(product: number, qty: number): Contract {
  return {
    product,
    qty,
    reward: Math.ceil(products[product].price * qty * 1.4),
    left: dayLength,
    accepted: false,
  }
}

export function initial(): Game {
  return {
    time: 0,
    cash: initialCash,
    sold: 0,
    reputation: 50,
    lost: 0,
    contracts: 0,
    owned: false,
    ledger: { revenue: 0, materials: 0, rent: 0, wages: 0, utilities: 0, investment: 0 },
    ingredients: [24, 16, 12, 10],
    prices: products.map((p) => p.price),
    dough: products.map(() => 0),
    stock: products.map(() => 0),
    workers: [person('Tu', 0, 'all', true), person('Mira', 16, 'baker'), person('Dani', 12, 'clerk')],
    tasks: [null, null, null],
    customers: [{ id: 1, product: 0, price: products[0].price, patience: 130, maxPatience: 130 }],
    contract: offer(0, 3),
    demo: [],
    level: { mix: 0, bake: 0, serve: 0 },
    nextArrival: 15,
    serial: 1,
    seed: 1679,
    fraction: 0,
  }
}

export function rank(g: Game): string {
  return g.owned ? 'Proprietar' : g.workers.slice(1).some((w) => w.hired) ? 'Manager' : 'Brutar'
}

export function profit(g: Game): number {
  const b = g.ledger
  return b.revenue - b.materials - b.wages - b.utilities - b.rent
}

export function upgradeCost(g: Game, action: Action): number {
  return [55, 105, 185, 0][g.level[action]]
}

function spend(g: Game, amount: number, bucket: Exclude<keyof Game['ledger'], 'revenue'>) {
  g.cash -= amount
  g.ledger[bucket] += amount
}

function receive(g: Game, payment: number) {
  g.ledger.revenue += payment
  g.cash += payment
}

function rate(g: Game, delta: number) {
  g.reputation = clamp(g.reputation + delta, 0, 100)
}

// One exclusive station of each type. The player and staff draw from the same
// bins. Reservation on acceptance prevents double spending during animations.
export function canWork(g: Game, job: Job, worker = 0): Result {
  const { action, product } = job
  const who = g.workers[worker]
  if (!Number.isInteger(worker) || !who?.hired) return fail('Angajat indisponibil.')
  if (!validProduct(product) || !actions.includes(action)) return fail('Operație necunoscută.')
  if (g.tasks[worker]) return fail('Termină operația în curs.')
  if (g.tasks.some((t) => t?.action === action)) return fail('Postul este ocupat.')
  if (worker !== 0 && who.role === 'baker' && action === 'serve')
    return fail('Brutarul lucrează la masă și la cuptor.')
  if (worker !== 0 && who.role === 'clerk' && action !== 'serve')
    return fail('Casierul lucrează la vânzare.')
  if (worker !== 0 && who.role === 'repeat') {
    const step = who.routine[who.cursor]
    if (step?.action !== action || step.product !== product)
      return fail('Pasul diferă de demonstrație.')
  }
  if (action === 'mix') {
    const missing = products[product].recipe.findIndex((amount, i) => g.ingredients[i] < amount)
    if (missing >= 0) return fail('Completează stocul de ' + ingredients[missing].toLowerCase() + '.')
  }
  if (action === 'bake' && !g.dough[product]) return fail('Pregătește aluatul la masă.')
  if (action === 'serve') {
    if (!g.stock[product]) return fail('Nu ai produsul copt.')
    if (!g.customers.some((c) => c.product === product))
      return fail('Nicio comandă pentru acest produs.')
  }
  return success('Post disponibil.')
}

function start(g: Game, job: Job, id: number): Result {
  const check = canWork(g, job, id)
  if (!check.ok) return check
  const { product, action } = job
  const item = products[product],
    worker = g.workers[id]
  const basic = action === 'serve' ? 1.65 : item[action]
  const duration = tenth(basic / (1 + g.level[action] * 0.22 + (worker.skill - 1) * 0.045))
  const task: Task = { action, product, duration, left: duration }
  if (action === 'mix') {
    item.recipe.forEach((quantity, i) => {
      g.ingredients[i] -= quantity
    })
  } else if (action === 'bake') {
    g.dough[product]--
    spend(g, 1, 'utilities')
  } else {
    g.stock[product]--
    task.customer = g.customers.find((c) => c.product === product)!.id
  }
  g.tasks[id] = task
  return success({ mix: 'Frământare', bake: 'Coacere', serve: 'Servire' }[action] + ' · ' + item.name)
}

function finish(g: Game, id: number, task: Task) {
  const { action, product } = task
  if (action === 'mix') g.dough[product]++
  if (action === 'bake') g.stock[product]++
  if (action === 'serve') {
    const index = g.customers.findIndex((c) => c.id === task.customer)
    if (index < 0) throw new Error('Rezervare fără comandă')
    const [client] = g.customers.splice(index, 1)
    receive(g, client.price)
    g.sold++
    rate(g, client.patience > client.maxPatience * 0.5 ? 2 : 1)
  }
  const worker = g.workers[id]
  worker.completed++
  worker.skill = Math.min(10, 1 + Math.floor(worker.completed / 7))
  if (id === 0) {
    g.demo.push({ action, product })
    if (g.demo.length > 6) g.demo.shift()
  } else if (worker.role === 'repeat') {
    worker.cursor = (worker.cursor + 1) % worker.routine.length
  }
  g.tasks[id] = null
}

// Material and task reservations are included in expected supply. A customer
// who is being served is already matched, including during the last second.
function needed(g: Game, index: number): number {
  const open = g.customers.filter(
    (c) => c.product === index && !g.tasks.some((t) => t?.customer === c.id),
  ).length
  const contract = g.contract.accepted && g.contract.product === index ? g.contract.qty : 0
  const pending = g.tasks.filter((t) => t?.product === index && t.action !== 'serve').length
  return open + contract - g.stock[index] - pending
}

export function nextJob(g: Game, id: number): Job | null {
  const worker = g.workers[id]
  if (!worker?.hired || g.tasks[id]) return null
  const available = (job: Job) => canWork(g, job, id).ok
  if (worker.role === 'repeat') {
    const job = worker.routine[worker.cursor]
    if (!job || !available(job)) return null
    // A worker may replay a production demonstration while customers wait or
    // for a contract plus one display sample, without draining the pantry.
    if (job.action === 'mix' && needed(g, job.product) < g.dough[job.product]) return null
    return { ...job }
  }
  const demand = g.customers.map((c) => c.product)
  if (worker.role !== 'baker') {
    for (const product of demand) {
      const job: Job = { action: 'serve', product }
      if (available(job)) return job
    }
    if (worker.role === 'clerk') return null
  }
  if (g.contract.accepted) demand.push(g.contract.product)
  for (const product of demand) {
    const need = needed(g, product)
    if (need <= 0) continue
    const bake: Job = { action: 'bake', product }
    if (available(bake)) return bake
    const mix: Job = { action: 'mix', product }
    if (need > g.dough[product] && available(mix)) return mix
  }
  return null
}

export function command(g: Game, cmd: Command): Result {
  switch (cmd.type) {
    case 'work':
      return start(g, cmd, cmd.worker)
    case 'price':
      if (
        !validProduct(cmd.product) ||
        !Number.isInteger(cmd.price) ||
        cmd.price < 1 ||
        cmd.price > 50
      )
        return fail('Alege un preț întreg între 1 și 50 lei.')
      g.prices[cmd.product] = cmd.price
      return success('Preț aplicat comenzilor noi.')
    case 'buy': {
      const deal = suppliers[cmd.supplier]
      if (!Number.isInteger(cmd.supplier) || !deal) return fail('Furnizor inexistent.')
      // The mill extends credit when the last flour has run out. The full amount
      // still leaves the ledger, so a player can recover without a free refill.
      const onCredit = cmd.supplier === 0 && g.ingredients[0] < 2 && g.cash < deal.cost
      if (g.cash < deal.cost && !onCredit) return fail('Fonduri insuficiente.')
      spend(g, deal.cost, 'materials')
      deal.pack.forEach((amount, i) => {
        g.ingredients[i] += amount
      })
      return success(
        onCredit ? 'Livrare pe credit. Soldul include datoria.' : 'Ingredientele au sosit.',
      )
    }
    case 'hire':
    case 'dismiss':
    case 'role':
    case 'train': {
      const worker = g.workers[cmd.worker]
      if (!Number.isInteger(cmd.worker) || !worker || cmd.worker === 0)
        return fail('Alege un angajat.')
      if (cmd.type === 'hire') {
        if (worker.hired) return fail('Face parte deja din echipă.')
        if (g.cash < hireCost) return fail('Fonduri insuficiente pentru angajare.')
        spend(g, hireCost, 'wages')
        worker.hired = true
        return success(worker.name + ' s-a alăturat echipei.')
      }
      if (!worker.hired) return fail('Angajează mai întâi persoana.')
      if (g.tasks[cmd.worker]) return fail('Așteaptă să se elibereze.')
      if (cmd.type === 'dismiss') {
        worker.hired = false
        return success('Contractul de muncă s-a încheiat.')
      }
      if (cmd.type === 'train') {
        if (!g.demo.length) return fail('Arată-i mai întâi o operație completă.')
        worker.role = 'repeat'
        worker.cursor = 0
        worker.routine = g.demo.map((job) => ({ ...job }))
        return success('Rutina a fost memorată de ' + worker.name + '.')
      }
      if (
        cmd.type !== 'role' ||
        !roles.includes(cmd.role) ||
        (cmd.role === 'repeat' && !worker.routine.length)
      )
        return fail('Arată-i mai întâi rutina.')
      worker.role = cmd.role
      worker.cursor = 0
      return success('Rol actualizat.')
    }
    case 'clear':
      g.demo = []
      return success('Următoarele acțiuni vor fi înregistrate.')
    case 'upgrade': {
      if (!actions.includes(cmd.action)) return fail('Post necunoscut.')
      if (g.level[cmd.action] === maxLevel) return fail('Ai atins nivelul maxim.')
      const price = upgradeCost(g, cmd.action)
      if (g.cash < price) return fail('Fonduri insuficiente pentru modernizare.')
      spend(g, price, 'investment')
      g.level[cmd.action]++
      return success('Echipament modernizat. Noile operații vor fi mai rapide.')
    }
    case 'accept':
      if (g.contract.accepted) return fail('Ai deja un contract activ.')
      g.contract.accepted = true
      g.contract.left = dayLength
      return success('Contract acceptat. Livrează lotul înainte de termen.')
    case 'deliver': {
      const c = g.contract
      if (!c.accepted) return fail('Acceptă mai întâi oferta.')
      if (g.stock[c.product] < c.qty) return fail('Lot incomplet.')
      g.stock[c.product] -= c.qty
      g.sold += c.qty
      g.contracts++
      receive(g, c.reward)
      rate(g, 5)
      refreshContract(g)
      return success('Contract livrat. Ai încasat ' + c.reward + ' lei.')
    }
    case 'own':
      if (g.owned) return fail('Deții deja brutăria.')
      if (g.cash < ownershipCost) return fail('Ai nevoie de ' + ownershipCost + ' lei.')
      if (!g.workers.slice(1).some((w) => w.hired)) return fail('Angajează cel puțin o persoană.')
      spend(g, ownershipCost, 'investment')
      g.owned = true
      return success('Ești proprietar. Nu mai plătești chirie.')
  }
  return fail('Comandă necunoscută.')
}

function random(g: Game) {
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0
  return g.seed / 4294967296
}
function refreshContract(g: Game) {
  const former = g.contract.product
  const offset = 1 + Math.floor(random(g) * (products.length - 1))
  const quantity = 3 + Math.min(4, Math.floor(g.contracts / 3))
  g.contract = offer((former + offset) % products.length, quantity)
}

// The door admits four people; unobserved foot traffic is not a lost sale.
// Budget is sampled for the selected item; the posted price is locked upon entry.
function arrival(g: Game) {
  if (g.customers.length < 4) {
    const staples = [0, 3, 1, 0, 1, 2, 4, 5]
    const product = staples[Math.floor(random(g) * staples.length)]
    const price = g.prices[product]
    const ceiling = Math.round(
      products[product].price * (0.89 + g.reputation * 0.0025 + random(g) * 0.44),
    )
    if (price <= ceiling) {
      const patience = 65 + Math.floor(random(g) * 36)
      g.customers.push({ id: ++g.serial, product, price, patience, maxPatience: patience })
    } else {
      g.lost++
      if (price > products[product].price * 1.65) rate(g, -1)
    }
  }
  const dayPhase = (g.time % dayLength) / dayLength
  const interval = dayPhase < 0.35 ? 13 : dayPhase < 0.72 ? 18 : 15
  g.nextArrival = tenth(g.time + interval + random(g) * 4 - g.reputation * 0.065)
}

function pulse(g: Game) {
  g.time = tenth(g.time + 0.1)
  // 1/10 s account ticks, no relation to the display frame rate.
  for (const [id, task] of g.tasks.entries()) {
    const w = g.workers[id]
    if (w.hired) {
      w.payroll += w.wage
      if (w.payroll >= dayLength * 10) {
        w.payroll -= dayLength * 10
        spend(g, 1, 'wages')
      }
    }
    if (!task) continue
    task.left = tenth(task.left - 0.1)
    if (task.left <= 0) finish(g, id, task)
  }
  for (let i = g.customers.length - 1; i >= 0; i--) {
    const client = g.customers[i]
    if (g.tasks.some((t) => t?.customer === client.id)) continue
    client.patience = tenth(client.patience - 0.1)
    if (client.patience <= 0) {
      g.customers.splice(i, 1)
      g.lost++
      rate(g, -2)
    }
  }
  g.contract.left = tenth(g.contract.left - 0.1)
  if (g.contract.left <= 0) {
    if (g.contract.accepted) rate(g, -6)
    refreshContract(g)
  }
  if (g.time % dayLength === 0) {
    if (!g.owned) spend(g, rentPerDay, 'rent')
    spend(g, 4, 'utilities')
  }
  if (g.time >= g.nextArrival) arrival(g)
}

/** Call only while playing. The renderer and the progress of hidden tabs never
 * pay wages or manipulate stock. A tick is a command to advance simulated time. */
export function tick(g: Game, seconds: number): void {
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 86400) return
  const elapsed = g.fraction + seconds
  const steps = Math.floor(elapsed * 10 + 1e-7)
  g.fraction = Math.max(0, Math.round((elapsed - steps / 10) * 1e10) / 1e10)
  if (steps && g.fraction < 1e-9) g.fraction = 0
  for (let n = 0; n < steps; n++) pulse(g)
}

export function encode(g: Game): string {
  return JSON.stringify({ version: 3, game: g })
}

const count = (n: number) => Number.isSafeInteger(n) && n >= 0
const duration = (n: number, max: number) => Number.isFinite(n) && n > 0 && n <= max
const validPrice = (n: number) => count(n) && n >= 1 && n <= 50
const validJob = (job: Job) => actions.includes(job.action) && validProduct(job.product)
const pack = (list: number[], size: number) =>
  Array.isArray(list) && list.length === size && list.every(count)

function validSave(g: Game): boolean {
  if (
    !Number.isFinite(g.time) ||
    g.time < 0 ||
    g.time > 1e10 ||
    tenth(g.time) !== g.time ||
    !Number.isFinite(g.fraction) ||
    g.fraction < 0 ||
    g.fraction >= 0.1 ||
    !duration(g.nextArrival - g.time, 23) ||
    !count(g.seed) ||
    g.seed > 0xffffffff
  )
    return false
  if (
    ![g.sold, g.reputation, g.lost, g.contracts, g.serial].every(count) ||
    typeof g.owned !== 'boolean' ||
    g.reputation > 100 ||
    g.serial < 1 ||
    g.contracts > g.sold
  )
    return false
  if (
    !pack(g.stock, products.length) ||
    !pack(g.dough, products.length) ||
    !pack(g.ingredients, ingredients.length) ||
    !pack(g.prices, products.length) ||
    !g.prices.every(validPrice)
  )
    return false
  if (
    !Object.keys(initial().ledger).every((k) => count(g.ledger[k as keyof Game['ledger']])) ||
    !Number.isSafeInteger(g.cash) ||
    g.cash !== initialCash + profit(g) - g.ledger.investment
  )
    return false
  if (!actions.every((a) => count(g.level[a]) && g.level[a] <= maxLevel)) return false
  if (
    !Array.isArray(g.customers) ||
    g.customers.length > 4 ||
    new Set(g.customers.map((c) => c.id)).size !== g.customers.length ||
    !g.customers.every(
      (c) =>
        count(c.id) &&
        c.id > 0 &&
        c.id <= g.serial &&
        validProduct(c.product) &&
        validPrice(c.price) &&
        duration(c.maxPatience, 130) &&
        duration(c.patience, c.maxPatience),
    )
  )
    return false
  const c = g.contract
  if (
    !validProduct(c.product) ||
    !count(c.qty) ||
    c.qty < 3 ||
    c.qty > 7 ||
    offer(c.product, c.qty).reward !== c.reward ||
    typeof c.accepted !== 'boolean' ||
    !duration(c.left, dayLength)
  )
    return false
  if (!Array.isArray(g.demo) || g.demo.length > 6 || !g.demo.every(validJob)) return false
  const people = initial().workers
  if (
    !Array.isArray(g.workers) ||
    g.workers.length !== people.length ||
    !g.workers[0].hired ||
    g.workers[0].role !== 'all' ||
    !g.workers.every(
      (w, i) =>
        w.name === people[i].name &&
        w.wage === people[i].wage &&
        count(w.completed) &&
        w.skill === Math.min(10, 1 + Math.floor(w.completed / 7)) &&
        typeof w.hired === 'boolean' &&
        count(w.payroll) &&
        w.payroll < dayLength * 10 &&
        roles.includes(w.role) &&
        Array.isArray(w.routine) &&
        w.routine.length <= 6 &&
        w.routine.every(validJob) &&
        count(w.cursor) &&
        w.cursor < Math.max(1, w.routine.length) &&
        (w.role !== 'repeat' || w.routine.length > 0),
    )
  )
    return false
  if (!Array.isArray(g.tasks) || g.tasks.length !== people.length) return false
  const busy = new Set<Action>()
  for (const [i, t] of g.tasks.entries()) {
    if (t === null) continue
    if (
      !g.workers[i].hired ||
      !validJob(t) ||
      !duration(t.duration, 5) ||
      !duration(t.left, t.duration) ||
      busy.has(t.action)
    )
      return false
    if (
      t.action === 'serve'
        ? !g.customers.some((c) => c.id === t.customer && c.product === t.product)
        : t.customer !== undefined
    )
      return false
    busy.add(t.action)
  }
  return true
}

/** The incompatible turn-based saves are never rewritten. Callers use a new key. */
export function decode(raw: string | null): Game {
  if (!raw || raw.length > 32768) return initial()
  try {
    const data = JSON.parse(raw)
    if (data.version === 3 && validSave(data.game)) return data.game
  } catch {
    // A partial write or invalid JSON must not break launch.
  }
  return initial()
}
