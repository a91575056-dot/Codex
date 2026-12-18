import { assign, choose, next, SHIFT_LENGTH, start, turn, type Game } from './engine.ts'

const VERSION = 1

export function encode(game: Game): string {
  return JSON.stringify({ version: VERSION, game })
}

/** Replay the current challenge from its opening balance. At most ten moves
 * check the ledger, inventory, worker cursor and phase against the same rules. */
function restore(g: Game): Game | null {
  if (!['record', 'menu'].includes(g.mode) || ![2, 3].includes(g.demand)) return null
  if (!Array.isArray(g.history) || g.history.length > 3 ||
      !Array.isArray(g.routine) || g.routine.length > 3 ||
      !Array.isArray(g.inputs) || g.inputs.length > SHIFT_LENGTH) return null
  const best = { '2': g.best['2'], '3': g.best['3'] }
  if (![g.cash, g.revenue, g.costs, g.round, best[2], best[3]].every(n => Number.isSafeInteger(n) && n >= 0)) return null
  if (g.round < 1 || best[2]! > 15 || best[3]! > 16) return null

  let verified = start()
  if (g.phase !== 'tutorial') {
    const opening = g.cash - g.revenue + g.costs
    const previous = g.round - 1
    if (!Number.isSafeInteger(opening) || opening < Math.max(0, 20 - previous * 2) || opening > 24 + previous * 16) return null
    if (previous === 0 && opening !== 20 && opening !== 24) return null
    verified = { ...next(verified, g.demand, g.mode), cash: opening, round: g.round }
    if (previous > 0) verified.best = best
    if (g.phase !== 'choice') verified = choose(verified, g.history.length || g.phase === 'training' ? 'loaf' : 'cake')
  }
  for (const job of g.history) verified = turn(verified, job).game
  if (g.routine.length) verified = assign(verified, g.routine)
  for (const action of g.inputs) verified = turn(verified, action).game

  return (Object.keys(verified) as (keyof Game)[]).every(
    key => JSON.stringify(verified[key]) === JSON.stringify(g[key]),
  ) ? verified : null
}

export function decode(raw: string | null): Game {
  if (!raw || raw.length > 4096) return start()
  try {
    const data = JSON.parse(raw)
    if (data.version === VERSION) return restore(data.game) ?? start()
  } catch {
    // Broken or incompatible local saves must not prevent launching the game.
  }
  return start()
}
