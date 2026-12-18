import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assign, choose, next, start, turn, type Action, type Game, type Mode } from '../src/engine.ts'
import { decode, encode } from '../src/save.ts'

function play(initial: Game, ...actions: Action[]): Game {
  return actions.reduce((g, action) => {
    const result = turn(g, action)
    assert.equal(result.error, undefined, action)
    return result.game
  }, initial)
}

function training(demand: 2 | 3 = 3, mode: Mode = 'record'): Game {
  const choice = next(start(), demand, mode)
  return play(choose(choice, 'loaf'), 'mix', 'bake', 'sell')
}

test('Tutorialul cere acțiunile în ordine și separă încasările de cele ale primei provocări', () => {
  const initial = start()
  const invalid = turn(initial, 'sell')
  assert.ok(invalid.error)
  assert.deepEqual(invalid.game, start())
  const ready = play(initial, 'mix', 'bake')
  assert.equal(ready.cash, 18)
  assert.equal(ready.bread, 1)
  const choice = play(ready, 'sell')
  assert.equal(choice.phase, 'choice')
  assert.equal(choice.cash, 24)
  assert.equal(choice.costs, 0)
  assert.equal(choice.revenue, 0)
  assert.equal(choice.bread, 0)
  assert.deepEqual(initial, start())
})

test('Ucenicul acceptă doar fragmente consecutive din tura demonstrată', () => {
  const g = training()
  assert.equal(g.phase, 'assign')
  assert.deepEqual(g.history, ['mix', 'bake', 'sell'])
  assert.deepEqual(assign(g, ['mix', 'sell']), g)
  assert.deepEqual(assign(g, ['bake']), g)
  assert.deepEqual(assign(g, ['sell', 'mix']), g)
  assert.deepEqual(choose(g, 'cake'), g)
  assert.equal(assign(g, ['bake', 'sell']).phase, 'shift')
  assert.deepEqual(assign(g, g.history).routine, g.history)
  assert.equal(g.phase, 'assign')
})

test('Prioritatea jucătorului și stocul de la începutul pasului limitează ucenicul', () => {
  const trainingDay = training()
  const g = assign(trainingDay, ['mix', 'bake'])
  const invalid = turn(g, 'sell')
  assert.ok(invalid.error)
  assert.deepEqual(invalid.game, g)
  const conflict = turn(g, 'mix')
  assert.equal(conflict.helper, null)
  assert.equal(conflict.game.cursor, 0)
  assert.equal(conflict.game.dough, 1)
  assert.equal(g.dough, 0)
  const parallel = turn(conflict.game, 'bake')
  assert.equal(parallel.helper, 'mix')
  assert.equal(parallel.game.dough, 1)
  assert.equal(parallel.game.bread, 1)
  const bakeFirst = assign(trainingDay, ['bake', 'sell'])
  const first = turn(bakeFirst, 'mix')
  assert.equal(first.helper, null)
  assert.equal(first.game.cursor, 0)
  assert.equal(turn(first.game, 'wait').helper, 'bake')
})

test('Rutina repetată după reluarea jocului livrează trei pâini în ambele moduri', () => {
  for (const mode of ['record', 'menu'] as const) {
    const g = assign(training(3, mode), ['mix', 'bake'])
    const partial = play(g, 'wait', 'wait', 'sell')
    const loaded = decode(encode(partial))
    assert.deepEqual(loaded, partial)
    const end = play(loaded, 'wait', 'sell', 'wait', 'sell')
    assert.equal(end.phase, 'result')
    assert.equal(end.sold, 3)
    assert.equal(end.dough + end.bread, 0)
    assert.equal(end.step, 7)
    assert.equal(end.revenue, 24)
    assert.equal(end.costs, 8)
    assert.equal(end.cash, 36)
    assert.equal(end.best['3'], 16)
    assert.deepEqual(turn(end, 'sell').game, end)
    const again = next(end, 2, mode)
    assert.equal(again.round, 2)
    assert.equal(again.cash, end.cash)
    assert.equal(again.best['3'], 16)
  }
})

// Enumerate all legal plays through the seven-step horizon to check actual incentives.
function maxProfit(g: Game): number {
  if (g.phase === 'result') return g.revenue - g.costs
  assert.equal(g.phase, 'shift')
  assert.ok(g.step < 7)
  let best = -Infinity
  for (const action of ['mix', 'bake', 'sell', 'wait'] as const) {
    const { error, game } = turn(g, action)
    if (error) continue
    assert.equal(game.step, g.step + 1)
    assert.ok(game.dough + game.bread + game.sold <= game.demand)
    assert.ok(Math.min(game.dough, game.bread, game.cash) >= 0)
    assert.equal(game.cash, 20 + game.revenue - game.costs)
    best = Math.max(best, maxProfit(game))
  }
  return best
}

test('Oferta optimă se inversează când cererea crește de la două la trei pâini', () => {
  for (const demand of [2, 3] as const) {
    const cake = choose(next(start(), demand, 'record'), 'cake')
    assert.equal(maxProfit(cake), 15)
    const demo = training(demand)
    const loaves = [demo.history.slice(0, 2), demo.history.slice(1), demo.history]
    assert.equal(Math.max(...loaves.map(r => maxProfit(assign(demo, r)))), demand === 2 ? 12 : 16)
  }
})

test('Reluarea provocării nu multiplică încasările și nu reține cheltuieli parțiale', () => {
  const choice = play(start(), 'mix', 'bake', 'sell')
  const partial = play(choose(choice, 'cake'), 'mix')
  assert.deepEqual(next(partial, 3, 'record'), choice)
  assert.deepEqual(next(training(), 3, 'record'), next(start(), 3, 'record'))
})

test('Salvările invalide sunt ignorate, iar o salvare validă păstrează starea completă', () => {
  const g = assign(training(), ['mix', 'bake'])
  assert.deepEqual(decode(encode(g)), g)
  for (const bad of [null, '', '{', '[]', '{}', 'null', encode({ ...g, cash: -10 }),
    encode({ ...g, cursor: 33 }), encode({ ...g, step: 0.5 })]) {
    assert.deepEqual(decode(bad), start())
  }
})

test('Toate etapele supraviețuiesc închiderii filei, inclusiv trecerea la o nouă rundă', () => {
  const intro = play(start(), 'mix')
  const choice = play(intro, 'bake', 'sell')
  const practice = play(choose(choice, 'loaf'), 'mix')
  const ready = play(practice, 'bake', 'sell')
  const auto = assign(ready, ready.history)
  const end = play(auto, 'wait', 'wait', 'wait', 'wait', 'wait', 'wait', 'wait')
  const replay = next(end, 2, 'menu')
  const cake = play(choose(replay, 'cake'), 'mix', 'bake')
  for (const g of [intro, choice, practice, ready, auto, end, replay, cake]) {
    assert.deepEqual(decode(encode(g)), g)
  }
  assert.equal(end.sold, 2)
  assert.equal(end.phase, 'result')
})
