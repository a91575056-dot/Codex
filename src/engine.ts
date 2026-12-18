/** One command is one logical beat. Nothing in the simulation depends on rendering or wall time. */
export type Job = 'mix' | 'bake' | 'sell'
export type Action = Job | 'wait'
export type Mode = 'record' | 'menu'
export type Phase = 'tutorial' | 'choice' | 'training' | 'assign' | 'shift' | 'result'
export type Product = 'cake' | 'loaf'

export interface Game {
  phase: Phase
  demand: 2 | 3
  mode: Mode
  dough: number
  bread: number
  sold: number
  step: number
  history: Job[]      // Demonstrated actions, retained after assignment
  routine: Job[]      // Apprentice program
  cursor: number
  inputs: Action[]    // Player actions during the production shift, for save validation
  cash: number
  revenue: number
  costs: number
  round: number
  best: Record<string, number>
}

export interface Turn {
  game: Game
  helper: Job | null
  error?: string
}

export const SHIFT_LENGTH = 7
export const RECIPE: readonly Job[] = ['mix', 'bake', 'sell']
const operations = {
  mix:  { dough: 1, bread: 0, sold: 0, cost: 1, income: 0 },
  bake: { dough: -1, bread: 1, sold: 0, cost: 1, income: 0 },
  sell: { dough: 0, bread: -1, sold: 1, cost: 0, income: 6 },
}
const emptyStock = { dough: 0, bread: 0, sold: 0 }

export function start(): Game {
  return {
    phase: 'tutorial', demand: 3, mode: 'record', ...emptyStock,
    step: 0, history: [], routine: [], cursor: 0, inputs: [],
    cash: 20, revenue: 0, costs: 0, round: 1, best: { '2': 0, '3': 0 },
  }
}

/** Changing scenario cancels an unfinished challenge, including all its transactions. */
export function next(g: Game, demand: Game['demand'], mode: Mode): Game {
  const finished = g.phase === 'result'
  return {
    ...start(), phase: 'choice', demand, mode,
    round: g.round + Number(finished), best: { ...g.best },
    cash: finished ? g.cash : g.cash - g.revenue + g.costs,
  }
}

export function choose(g: Game, product: Product): Game {
  if (g.phase !== 'choice') return g
  if (product === 'loaf' && g.cash >= operations.mix.cost + operations.bake.cost) {
    return { ...g, phase: 'training' }
  }
  // Prepaid special order remains possible even if the bakery runs out of cash.
  if (product !== 'cake') return g
  return { ...g, phase: 'shift', cash: g.cash + 10 - 3, revenue: 10, costs: 3 }
}

export function assign(g: Game, routine: Job[]): Game {
  if (g.phase !== 'assign' || routine.length < 2 || routine.length > RECIPE.length) return g
  const source = g.mode === 'record' ? g.history : RECIPE
  const valid = source.some((_, i) => routine.every((job, j) => source[i + j] === job))
  if (!valid) return g
  return { ...g, phase: 'shift', routine: [...routine] }
}

function blocked(g: Game, job: Job, budget: number): string | undefined {
  if (job === 'mix' && g.dough + g.bread + g.sold >= g.demand) return 'Ai destul aluat pentru toate comenzile.'
  if (job === 'bake' && g.dough < 1) return 'Frământă aluatul înainte de coacere.'
  if (job === 'sell' && g.bread < 1) return 'Coace o pâine înainte de vânzare.'
  if (budget < operations[job].cost) return 'Nu ai suficiente monede.'
}

function perform(g: Game, job: Job): Game {
  const delta = operations[job]
  return {
    ...g, dough: g.dough + delta.dough, bread: g.bread + delta.bread, sold: g.sold + delta.sold,
    cash: g.cash + delta.income - delta.cost,
    revenue: g.revenue + delta.income, costs: g.costs + delta.cost,
  }
}

function demonstrate(g: Game, job: Job): Game {
  const updated = perform(g, job)
  const history = [...g.history, job]
  if (history.length < RECIPE.length) return { ...updated, history }
  if (g.phase === 'tutorial') {
    return { ...next(g, g.demand, g.mode), cash: updated.cash }
  }
  return { ...updated, ...emptyStock, phase: 'assign', history }
}

export function turn(g: Game, a: Action): Turn {
  const reject = (error: string): Turn => ({ game: g, helper: null, error })
  if (g.phase === 'tutorial' || g.phase === 'training') {
    if (a !== RECIPE[g.history.length]) return reject('Urmează pașii rețetei.')
    return { game: demonstrate(g, a), helper: null }
  }
  if (g.phase !== 'shift') return reject('Tura nu este activă.')
  if (a !== 'wait') {
    const reason = blocked(g, a, g.cash)
    if (reason) return reject(reason)
  }

  // Both workers see the stock at the start of the beat. Reserve the player's
  // station and budget first. A blocked apprentice retries the same job later.
  const available = g.cash - (a === 'wait' ? 0 : operations[a].cost)
  const candidate = g.routine[g.cursor]
  const helper = candidate && candidate !== a && !blocked(g, candidate, available) ? candidate : null
  let updated: Game = { ...g, step: g.step + 1, inputs: [...g.inputs, a] }
  if (a !== 'wait') updated = perform(updated, a)
  if (helper) {
    updated = perform(updated, helper)
    updated.cursor = (g.cursor + 1) % g.routine.length
  }
  if (updated.sold === g.demand || updated.step === SHIFT_LENGTH) {
    updated.phase = 'result'
    const profit = updated.revenue - updated.costs
    updated.best = { ...g.best, [g.demand]: Math.max(g.best[g.demand] ?? 0, profit) }
  }
  return { game: updated, helper }
}
