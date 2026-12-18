import { autoDetectRenderer, Container, Rectangle, Sprite, Texture } from 'pixi.js'
import { drawEffects } from './effects'
import { item } from './items'
import { play } from './audio'
import { fit } from './layout'
import type { Game, Action, Job } from './engine'

type Point = readonly [number, number]
type Pose = Job | 'walk' | 'idle'
// Coordinates use the artwork as a unit square divided into 1000 parts.
// Pixi draws in device pixels. Nothing in this module advances the economy.
const stage = new Container()
const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
const layer = document.querySelector<HTMLCanvasElement>('#effects')!
const effects = layer.getContext('2d')!
const scene = document.getElementById('stage')!
const targets = document.getElementById('cast-targets')!
const fx = document.getElementById('fx')!
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const stations: Record<Job, Point> = { mix: [429, 534], bake: [624, 423], sell: [586, 602] }
const home: Point[] = [
  [502, 582],
  [743, 512],
]
const queue: Point[] = [
  [320, 879],
  [157, 814],
  [209, 923],
]
const poses: Pose[] = ['idle', 'walk', 'mix', 'bake', 'sell']
const roles = [0, 5, 10, 12, 14]
const actors: Actor[] = []
const frames: Texture[] = []
let renderer: Awaited<ReturnType<typeof autoDetectRenderer>>
let state: Game
let previous: Game
let change = 0,
  entrance = 0,
  sale = false,
  working = false
let impacts: { job: Job; time: number }[] = []
let lastRender = 0,
  lastFrame = 0,
  slow = 0
let scaleLimit = 1280
let dirty = true
let shadow: Texture
const phaseWithClients = (g: Game) => ['tutorial', 'training', 'shift'].includes(g.phase)
function shadowTexture() {
  const image = document.createElement('canvas')
  image.width = 128
  image.height = 64
  const c = image.getContext('2d')!
  c.scale(2, 1)
  const feather = c.createRadialGradient(32, 32, 2, 32, 32, 32)
  feather.addColorStop(0, '#4e2419a8')
  feather.addColorStop(0.46, '#73311773')
  feather.addColorStop(1, '#7e3a1800')
  c.fillStyle = feather
  c.fillRect(0, 0, 64, 64)
  return Texture.from(image)
}
function trajectory(a: Point, b: Point, p: number): Point {
  const f = Math.max(0, Math.min(1, p))
  const s = f * f * (3 - 2 * f)
  return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]
}
class Actor {
  group = new Container()
  body = new Sprite(frames[0])
  shade = new Sprite(shadow)
  point: Point
  start: Point
  to: Point
  action?: Job
  target?: HTMLButtonElement
  constructor(public index: number) {
    this.point = this.start = this.to = home[index] || queue[index - 2]
    this.shade.anchor.set(0.5)
    this.body.anchor.set(0.5, 0.942)
    this.group.addChild(this.shade, this.body)
    stage.addChild(this.group)
    if (index <= 2) {
      const button = document.createElement('button')
      button.dataset.do = ['chef', 'mira', 'customer'][index]
      button.className = 'actor'
      button.setAttribute('aria-label', ['Brutarul', 'Mira', 'Comanda clientului'][index])
      if (index === 1) button.innerHTML = '<span class="tag">Mira</span>'
      if (index === 2) button.innerHTML = '<span class="order">' + item('bread') + '</span>'
      targets.append(button)
      this.target = button
    }
  }
  setVisible(on: boolean) {
    if (this.group.visible !== on) dirty = true
    this.group.visible = on
    if (this.target && this.target.hidden === on) this.target.hidden = !on
  }
  position(pt: Point, role: number, pose: Pose, t: number, right: boolean) {
    const height = role < 2 ? (role === 0 ? 268 : 247) : 227
    const [x, y] = pt
    const duration = pose === 'idle' ? 2.45 : pose === 'walk' ? 0.55 : 0.65
    const cycle = ((8 * t) / duration) % 8
    const frame = pose === 'idle' && cycle >= 5.35 && cycle < 6 ? 6 : Math.floor(cycle)
    const key = (roles[role] + poses.indexOf(pose)) * 8 + frame
    if (
      this.body.texture !== frames[key] ||
      this.point[0] !== x ||
      this.point[1] !== y ||
      this.body.scale.x < 0 !== right
    )
      dirty = true
    this.body.texture = frames[key]
    this.body.scale.set((height / 248) * (right ? -1 : 1), height / 248)
    this.shade.width = height * 0.69
    this.shade.height = height * 0.19
    this.shade.position.set(8, 0)
    this.group.zIndex = y
    this.group.position.set(x, y)
    if (
      this.target &&
      (pt[0] !== this.point[0] || pt[1] !== this.point[1] || !this.target.style.left)
    ) {
      this.target.style.left = x / 10 + '%'
      this.target.style.top = y / 10 + '%'
    }
    this.point = pt
  }
  worker(time: number, age: number) {
    const walking = age < 0.38 && (this.start[0] !== this.to[0] || this.start[1] !== this.to[1])
    const pose = walking ? 'walk' : this.action && age < 1.04 ? this.action : 'idle'
    const right = walking ? this.to[0] > this.start[0] : this.action ? this.action !== 'mix' : false
    const point = walking ? trajectory(this.start, this.to, age / 0.38) : this.to
    this.position(
      point,
      this.index,
      pose,
      pose === 'idle' ? time + this.index : Math.max(0, age - (walking ? 0 : 0.38)),
      right,
    )
  }
  guest(time: number, now: number) {
    const i = this.index - 2
    const since = now - change,
      entry = now - entrance
    // Interpolate the old queue until the guest reaches the exit.
    const served = !reduced.matches && sale && since < 1.33
    const g = served ? previous : state
    const count = g.phase === 'shift' ? g.demand - g.sold : 1
    const on = phaseWithClients(g) && i < count
    this.setVisible(on)
    if (!on) return
    let pt = queue[i],
      right = true,
      moving = false
    const enter = entry - 0.12 * i
    const exit = (since - 0.48) / 0.82
    if (!reduced.matches && served && exit > 0) {
      pt = trajectory(pt, i === 0 ? [-115, 1084] : queue[i - 1], exit)
      right = i !== 0
      moving = true
    } else if (!reduced.matches && enter < 0.85) {
      pt = trajectory([-98, 965 + 40 * i], pt, enter / 0.85)
      moving = true
    }
    if (this.target)
      this.target.classList.toggle(
        'ordering',
        (!moving || reduced.matches) && (!served || exit < 0),
      )
    const role = 2 + ((g.sold + g.round - 1 + i) % 3)
    this.position(pt, role, moving ? 'walk' : 'idle', time + i * 0.32, right)
  }
}
function resize() {
  fit()
  if (!renderer) return
  const viewport = document.getElementById('viewport')!
  const bottom = Math.min(923, 477 + (500 * viewport.clientHeight) / scene.clientWidth)
  queue[2] = [210, bottom]
  queue[0] = [327, Math.min(879, bottom - 36)]
  queue[1] = [152, Math.min(814, bottom - 90)]
  const n = Math.min(
    scaleLimit,
    Math.ceil(scene.clientWidth * Math.min(Math.max(devicePixelRatio, 1.65), 2.4)),
  )
  if (n < 1 || canvas.width === n) return
  dirty = true
  renderer.resize(n, n)
  stage.scale.set(n / 1000)
  layer.width = layer.height = Math.min(n, 960)
  effects.setTransform(layer.width / 1000, 0, 0, layer.height / 1000, 0, 0)
}
function animate(ms: number) {
  requestAnimationFrame(animate)
  if (document.hidden || !state) return
  const reducedMotion = reduced.matches
  const now = ms * 0.001
  const age = now - change
  const frozen = !document.getElementById('overlay')!.hidden && age > 1.5
  if (ms - lastFrame < (frozen ? 150 : reducedMotion ? 48 : 15.5)) return
  lastFrame = ms
  if (!frozen && !reducedMotion && scaleLimit > 800) {
    const dt = ms - lastRender
    slow = dt > 32 && dt < 140 ? slow + 1 : Math.max(0, slow - 1)
    if (slow > 24) {
      scaleLimit = 800
      resize()
    }
  }
  lastRender = ms
  const time = reducedMotion ? 0 : now
  for (const actor of actors) {
    if (actor.index < 2) {
      if (actor.group.visible) actor.worker(time, reducedMotion ? 2 : Math.max(0, age))
    } else actor.guest(time, now)
  }
  // Ambient particles live on their own canvas. Reuse the actor layer between poses.
  if (dirty) {
    stage.sortChildren()
    renderer.render(stage)
    dirty = false
  }
  effects.clearRect(0, 0, 1000, 1000)
  impacts = impacts.filter((e) => now - e.time < 1.5)
  if (!reducedMotion)
    drawEffects(
      effects,
      time,
      impacts.filter((e) => now >= e.time).map((e) => ({ job: e.job, age: now - e.time })),
    )
}
function feedback(job: Job, auto: boolean) {
  const b = document.createElement('b')
  const [x, y] = stations[job]
  b.style.left = (x + (job === 'mix' ? -148 : 150)) / 10 + '%'
  b.style.top = (y - 137) / 10 + '%'
  b.innerHTML = (auto ? 'Mira ' : '') + (job === 'sell' ? '+6' : '−1') + item('coin')
  fx.appendChild(b)
  setTimeout(() => b.remove(), 1120)
}
export function busy() {
  return working
}
export function update(g: Game, a?: Action, h?: Job | null, onEnd?: () => void) {
  previous = state || g
  state = g
  change = performance.now() / 1000
  sale = a === 'sell' || h === 'sell'
  if (!a && (g.phase !== previous.phase || entrance === 0)) entrance = change
  actors[1].setVisible(!!g.routine.length || g.phase === 'training' || g.phase === 'assign')
  const jobs = [a === 'wait' ? null : a, h]
  for (const [i, actor] of actors.slice(0, 2).entries()) {
    const job = jobs[i]
    actor.action = job || undefined
    actor.start = a ? actor.point : home[i]
    actor.to = job
      ? stations[job]
      : i === 0 && h === 'mix'
        ? [653, 511]
        : i === 0 && h === 'sell'
          ? [450, 492]
          : home[i]
  }
  if (!a) {
    fx.replaceChildren()
    impacts = []
    return
  }
  working = true
  const duration = reduced.matches ? 120 : sale ? 1340 : 980
  const delay = reduced.matches ? 15 : 440
  for (const [i, job] of jobs.entries()) {
    if (!job) continue
    impacts.push({ job, time: change + delay / 1000 })
    setTimeout(() => {
      feedback(job, !!i)
      play(job)
    }, delay)
  }
  scene.dataset.activity = a
  setTimeout(() => {
    working = false
    delete scene.dataset.activity
    onEnd?.()
  }, duration)
}
export async function init(g: Game) {
  fit()
  const image = new Image()
  image.src = '/cast.webp'
  const output = await autoDetectRenderer({
    canvas,
    width: 1,
    height: 1,
    preference: ['webgl', 'canvas'],
    backgroundAlpha: 0,
    antialias: false,
    resolution: 1,
  })
  renderer = output
  canvas.addEventListener('webglcontextrestored', () => {
    dirty = true
  })
  canvas.dataset.backend = output.name
  await image.decode()
  // All roles share the same sheet, including on the Canvas fallback.
  const atlas = Texture.from(image)
  for (let i = 0; i < 128; i++)
    frames.push(
      new Texture({
        source: atlas.source,
        frame: new Rectangle((i % 8) * 208, Math.floor(i / 8) * 248, 208, 248),
      }),
    )
  shadow = shadowTexture()
  for (let i = 0; i < 5; i++) actors.push(new Actor(i))
  update(g)
  resize()
  new ResizeObserver(resize).observe(document.getElementById('game')!)
  window.addEventListener('resize', resize)
  requestAnimationFrame(animate)
}
