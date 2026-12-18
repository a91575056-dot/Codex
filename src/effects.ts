// The effects clock is purely visual. A frame can be redrawn at any time, even after
// a suspended tab resumes, without advancing a particle simulation or the economy.
type Context = CanvasRenderingContext2D
type Impact = { job: 'mix' | 'bake' | 'sell'; age: number }
const { sin, cos, PI } = Math
const TAU = 2 * PI
const CELL = 128
const enum Tile {
  Glow,
  Dust,
  Mist,
  Flour,
  Spark,
  Star,
  Coin,
  Wing,
}
let sheet: HTMLCanvasElement | undefined

/** Small premultiplied sprites avoid per-particle gradients and blur passes on mobile. */
function makeSheet() {
  const atlas = document.createElement('canvas')
  atlas.width = CELL * 8
  atlas.height = CELL
  const c = atlas.getContext('2d')!
  c.translate(64, 64)
  function halo(id: Tile, ...colors: [number, string][]) {
    c.save()
    c.translate(CELL * id, 0)
    const fill = c.createRadialGradient(0, 0, 0, 0, 0, 63)
    for (const [offset, color] of colors) fill.addColorStop(offset, color)
    c.fillStyle = fill
    c.fillRect(-64, -64, CELL, CELL)
    c.restore()
  }
  halo(Tile.Glow, [0, '#fff586'], [0.32, '#ffb005bd'], [0.62, '#ff840060'], [1, '#ff7c0000'])
  halo(Tile.Dust, [0, '#ffffff'], [0.22, '#fffec2'], [0.45, '#ffdb8377'], [1, '#ffde7900'])
  halo(Tile.Mist, [0, '#fffefa'], [0.46, '#fffdf39c'], [1, '#fffdfa00'])
  halo(Tile.Flour, [0, '#fffefa'], [0.56, '#fffdf3'], [0.96, '#fffdfa00'])
  halo(Tile.Spark, [0, '#fffbd2'], [0.23, '#ffd73f'], [0.52, '#fd791e77'], [1, '#ff811200'])
  halo(Tile.Star, [0, '#ffffef'], [0.12, '#ffeba5'], [0.55, '#ffd57366'], [1, '#ffda7a00'])
  c.translate(Tile.Star * CELL, 0)
  c.fillStyle = '#fffff4'
  c.fill(new Path2D('M0 -62 Q3 -4 46 0 Q3 3 0 62 Q-4 3 -46 0 Q-4 -4 0 -62'))
  c.translate(CELL, 0)
  function disk(y: number, r: number, ...colors: string[]) {
    const fill = c.createLinearGradient(-r * 0.6, -r, r * 0.6, r)
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color))
    c.fillStyle = fill
    c.beginPath()
    c.arc(0, y, r, 0, TAU)
    c.fill()
  }
  disk(2, 60, '#df8127', '#b94815', '#f39b0b', '#a03c18')
  disk(-2, 57, '#fff9b7', '#ffef54', '#ffb126', '#ffef64')
  disk(-2, 46, '#cf5e05', '#fac622', '#ffff92')
  disk(-1, 42, '#f59e03', '#ffc227', '#ff8406')
  const stamp = new Path2D('M0 -34 L10 -14 33 -11 16 4 21 27 0 17 -21 27 -16 4 -33 -11 -10 -14Z')
  c.fillStyle = '#da6408'
  c.translate(0, 4)
  c.fill(stamp)
  c.translate(0, -5)
  const bevel = c.createLinearGradient(-22, -30, 12, 20)
  bevel.addColorStop(0, '#fffde3')
  bevel.addColorStop(1, '#ffdc3e')
  c.fillStyle = bevel
  c.fill(stamp)
  c.translate(CELL, 1)
  const wing = new Path2D(
    'M-60 0 C-22 -66 54 -78 43 -33 Q41 -12 7 -5 C53 6 -1 71 -24 40 Q-49 22 -60 0',
  )
  const grad = c.createLinearGradient(-60, 0, 45, -40)
  grad.addColorStop(0, '#ff9e19')
  grad.addColorStop(0.65, '#fff795')
  grad.addColorStop(1, '#fffdf3')
  c.fillStyle = grad
  c.fill(wing)
  c.lineWidth = 5
  c.strokeStyle = '#985512'
  c.stroke(wing)
  return atlas
}

function sprite(c: Context, tile: Tile, x: number, y: number, w: number, alpha: number, h = w) {
  if (alpha <= 0.005 || w < 0.4) return
  c.globalAlpha = alpha
  c.drawImage(sheet!, CELL * tile, 0, CELL, CELL, x - w / 2, y - h / 2, w, h)
}

function hearth(c: Context, t: number, heat: number) {
  const pulse = 0.37 + 0.07 * sin(t * 9.7) + 0.035 * sin(t * 16.3)
  sprite(c, Tile.Glow, 760, 256, 218 + 115 * heat, pulse + heat * 0.42, 175 + 78 * heat)
  // Reflected light on the golden brick lip and glazed tiles.
  sprite(c, Tile.Glow, 748, 291, 226, pulse * 0.45 + heat * 0.28, 52)
  sprite(c, Tile.Glow, 702, 407, 265, pulse * 0.24 + heat * 0.18, 97)
  for (let i = 0; i < 5; i++) {
    const x = 741 + 11 * i
    const y = 257 + i * 2.1
    const a = t * (7.1 + i * 0.39) + i * 1.6
    const height = 36 - 4 * (i - 2) ** 2 + 5 * sin(a) + 3.5 * cos(a * 1.9) + 5 * heat
    const drift = sin(a * 0.97) * 7
    for (let layer = 0; layer < 3; layer++) {
      const r = 10 - 2.1 * layer
      const h = height * (1 - layer * 0.28)
      c.globalAlpha = layer === 0 ? 0.43 : 0.68
      c.fillStyle = layer === 0 ? '#ff7906' : layer === 1 ? '#ffdf18' : '#fffccd'
      c.beginPath()
      c.moveTo(x - r, y)
      c.bezierCurveTo(
        x - r * 1.5,
        y - h * 0.43,
        x + drift * 1.3,
        y - h * 0.62,
        x + drift - 2,
        y - h,
      )
      c.bezierCurveTo(x + drift * 0.4 + r, y - h * 0.68, x + r * 1.3, y - h * 0.3, x + r, y + 2.4)
      c.quadraticCurveTo(x, y - 2, x - r, y)
      c.fill()
    }
  }
  for (let i = 0; i < 8; i++) {
    const s = (t * (0.61 + 0.17 * (i % 3)) + i * 0.231) % 1
    const x = 756 + 27 * cos(i * 7) + 6 * sin(7 * s + i)
    sprite(c, Tile.Spark, x, 259 - s * (58 + i * 2), 6 + (i % 3), sin(PI * s), 13)
  }
}

const pastries = [
  [495, 661],
  [575, 610],
  [720, 568],
  [808, 530],
]
function steam(c: Context, t: number) {
  for (let i = 0; i < pastries.length; i++) {
    const [x, y] = pastries[i]
    const s = (t * 0.46 + i * 0.361) % 1
    // A soft core and a wider haze rise and spread along a curling path.
    for (let k = 0; k < 7; k++) {
      const u = (s + k * 0.06) % 1
      const cx = x + 13 * u + sin(u * 8 + i + t * 1.2) * (4 + 11 * u)
      sprite(c, Tile.Mist, cx, y - u * 96, 12 + u * 27, 0.27 * sin(PI * u), 37 + 16 * u)
    }
  }
}

const glints = [
  [834, 266],
  [910, 451],
  [760, 169],
  [193, 367],
  [242, 530],
  [770, 653],
  [514, 765],
  [559, 270],
]
function sunshine(c: Context, t: number) {
  for (let i = 0; i < 19; i++) {
    const u = (t * 0.13 + i * 0.629) % 1
    const x = 60 + ((i * 133.79) % 358) + u * 145 + sin(t + 2 * i) * 11
    const y = 119 + i * 16.4 + u * 124 + 9 * sin(7 * u + i)
    sprite(c, Tile.Dust, x, y, 5 + (i % 4) * 3.3, sin(PI * u) * 0.82)
  }
  for (let i = 0; i < glints.length; i++) {
    const p = (t + 2.735 * i) % 7
    if (p < 0.82) {
      const brightness = sin((PI * p) / 0.82) ** 2
      sprite(c, Tile.Star, glints[i][0], glints[i][1], 40 * brightness, brightness)
    }
  }
  // Tiny butterfly among the lavender bushes in the window.
  const cycle = ((t % 12) * TAU) / 12
  const flight = (1 - cos(cycle)) / 2
  c.save()
  c.translate(
    269 - 148 * flight + 21 * flight * sin(cycle * 4),
    204 - 68 * flight + 19 * sin(5 * cycle) * flight,
  )
  c.rotate(-1.05 * sin(cycle) - 0.18)
  const flap = 0.6 + 0.39 * sin(20 * t - (144 * sin(cycle)) / TAU)
  const w = 14 * flap
  sprite(c, Tile.Wing, w / 2, 0, w, 1, 19)
  c.scale(-1, 1)
  sprite(c, Tile.Wing, w / 2, 0, w, 1, 19)
  c.fillStyle = '#854319'
  c.beginPath()
  c.ellipse(0, 0, 1.5, 4.8, 0, 0, TAU)
  c.fill()
  c.restore()
}

function flour(c: Context, age: number) {
  for (let i = 0; i < 27; i++) {
    const p = age / (0.63 + (i % 6) * 0.092)
    if (p >= 1) continue
    const x = 238 + cos(i * 13.8) * (16 + 92 * p)
    const y = 378 - p * (204 + 86 * sin(i)) + 230 * p * p
    const cloud = i < 8
    const size = cloud ? 44 + 63 * p : 3 + (i % 6)
    sprite(c, cloud ? Tile.Mist : Tile.Flour, x, y, size, (cloud ? 0.62 : 1) * (1 - p * p))
  }
}

function revenue(c: Context, age: number) {
  for (let i = 0; i < 5; i++) {
    const p = (age - i * 0.09) / 0.88
    if (p <= 0 || p >= 1) continue
    const x = 911 - (40 + i * 26) * sin(p * PI) + 23 * p
    const y = 472 - 410 * p - 46 * sin(PI * p)
    const fade = Math.min(1, (1 - p) * 5)
    const h = (29 + 21 * sin(PI * p)) * fade
    const w = h * (0.19 + 0.81 * Math.abs(cos(p * TAU + i * 0.8)))
    sprite(c, Tile.Glow, x, y, h * 1.9, 0.52 * fade)
    sprite(c, Tile.Coin, x, y, w, fade, h)
    sprite(c, Tile.Star, x - 0.28 * w, y - h * 0.32, h * 0.76, w / h)
  }
}

/** Draw in a 1000 × 1000 logical square, over the bakery, using elapsed seconds. */
export function drawEffects(c: Context, t: number, events: ReadonlyArray<Impact>): void {
  sheet ??= makeSheet()
  c.save()
  let heat = 0
  for (const { job, age } of events) {
    if (job === 'bake' && age >= 0 && age < 1.25) {
      heat = Math.max(heat, (1 - 0.8 * age) ** 2)
    }
  }
  hearth(c, t, heat)
  steam(c, t)
  sunshine(c, t)
  for (const { job, age } of events) {
    if (age < 0 || age >= 1.5) continue
    if (job === 'mix') flour(c, age)
    if (job === 'sell') revenue(c, age)
  }
  c.restore()
}
