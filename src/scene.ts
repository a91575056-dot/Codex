import { drawBakery, effects } from './bakery'
import { person } from './people'
import type { Game, Action, Job } from './engine'
import { item } from './items'

const canvas = document.querySelector('canvas')!
const c = canvas.getContext('2d')!
const bg = document.createElement('canvas')
bg.width = bg.height = 240
drawBakery(bg.getContext('2d')!)
const positions: Record<Job, number[]> = { mix: [66, 155], bake: [169, 122], sell: [140, 159] }
class Worker {
  from: number[]
  to: number[]
  since = -5000
  constructor(
    public name: 'baker' | 'helper',
    public home: number[],
  ) {
    this.from = this.to = home
  }
  position(t: number) {
    const f = Math.min(1, Math.max(0, (t - this.since) / 310))
    return this.to.map((v, i) => this.from[i] + (v - this.from[i]) * f)
  }
  go(a?: Action | null) {
    const t = performance.now()
    this.from = this.position(t)
    this.to = a && a !== 'wait' ? positions[a] : this.home
    this.since = t
  }
  paint(t: number) {
    const [x, y] = this.position(t)
    const elapsed = t - this.since
    person(
      c,
      this.name,
      Math.round(x),
      Math.round(y),
      t / 1000,
      elapsed < 310,
      this.to[0] < 110 ? -1 : 1,
      elapsed >= 310 && elapsed < 900 && this.to !== this.home,
    )
  }
}
const chef = new Worker('baker', [107, 132]),
  helper = new Worker('helper', [204, 139])
let game: Game
let last = 0
function frame(t: number) {
  requestAnimationFrame(frame)
  if (!game || t - last < 30) return
  last = t
  c.drawImage(bg, 0, 0)
  effects(c, t / 1000)
  chef.paint(t)
  if (game.routine.length || game.phase === 'training' || game.phase === 'assign') helper.paint(t)
  const waiting = game.phase === 'shift' ? game.demand - game.sold : 1
  const clients = ['girl', 'boy', 'elder'] as const
  for (let i = 0; i < waiting; i++)
    person(
      c,
      clients[(game.sold + i + game.round - 1) % 3],
      [144, 182, 212][i],
      [227, 231, 225][i],
      t / 1000,
      false,
      -1,
      false,
    )
}
requestAnimationFrame(frame)
export function update(g: Game, a?: Action, h?: Job | null) {
  game = g
  chef.go(a)
  helper.go(h)
  if (a && a !== 'wait') float(a)
  if (h) float(h, true)
}
function float(job: Job, auto = false) {
  const b = document.createElement('b')
  const [x, y] = positions[job]
  b.style.left = x / 2.4 + '%'
  b.style.top = (y - 46) / 2.4 + '%'
  b.innerHTML = (auto ? 'Mira ' : '') + (job === 'sell' ? '+6' : '−1') + item('coin')
  document.getElementById('fx')!.append(b)
  setTimeout(() => b.remove(), 1200)
}
