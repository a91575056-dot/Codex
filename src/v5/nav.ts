import { crossings, walkSignal } from './traffic.ts'
export interface Point {
  x: number
  z: number
}
export interface Block extends Point {
  w: number
  d: number
}
export const posts = {
  mix: { x: -0.96, z: -0.48, yaw: -Math.PI / 2 },
  bake: { x: -1.1, z: -2.31, yaw: Math.PI },
  serve: { x: 1.29, z: 0.96, yaw: 0 },
  storage: { x: 3.28, z: -2.42, yaw: Math.PI },
}
export const inside = (p: Point) => Math.abs(p.x) < 5 && Math.abs(p.z) < 4.09
export const distance = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.z - q.z)
const rect = (x: number, z: number, w: number, d: number) => ({ x, z, w, d })
export const shopBounds = [
  rect(-3.54, -3.58, 1.47, 0.84),
  rect(4.68, 3.15, 0.65, 0.7),
  rect(-2.6, -0.45, 2.5, 1.25),
  rect(-0.4, 1.9, 4.4, 1),
  rect(-1.1, -3.38, 2.64, 1.24),
  rect(3.3, -3.45, 2.7, 1.16),
  rect(0, -3.97, 10, 0.22),
  rect(-4.62, 0, 0.99, 8),
  rect(5, 0, 0.26, 8),
  rect(-1.45, 4, 7.1, 0.17),
  rect(4.45, 4, 1.1, 0.17),
]
export const slots = [
  { x: 4.16, z: -1.43 },
  { x: 4.16, z: 0.08 },
  { x: 4.16, z: 1.67 },
]
export function waitToCross(a: Point, b: Point | undefined, t: number) {
  if (!b || walkSignal(t)) return false
  const dz = b.z - a.z
  return (
    (a.z <= 7.96 && a.z > 7.72 && dz > 0.01 && b.z >= 7.96) ||
    (a.z >= 14.04 && a.z < 14.28 && dz < -0.01 && b.z <= 14.04)
  )
}
const pitch = 0.25,
  extent = 24,
  N = (60 + extent) / pitch + 1
const key = (x: number, z: number) => x + N * z
const coordinate = (i: number) => ({
  x: (i % N) * pitch - extent,
  z: Math.floor(i / N) * pitch - extent,
})
const cell = (n: number) => Math.min(N - 1, Math.max(0, Math.round((n + extent) / pitch)))

/** Walkability is rasterized once. Use 8-way A* with no diagonal corner cuts,
 * then remove unnecessary points only when the swept path is clear. */
export class Navigation {
  private solid = new Uint8Array(N * N)
  private base = new Uint8Array(N * N)
  constructor(bounds: Block[] = []) {
    this.add([...shopBounds, ...bounds])
    // Crossing corridors are the only legal paths through the moving lanes.
    for (let z = cell(8); z <= cell(14); z++)
      for (let x = 0; x < N; x++) {
        if (!crossings.some((mid) => Math.abs(x * pitch - extent - mid) < 1.06))
          this.solid[key(x, z)] = 1
      }
    this.base.set(this.solid)
  }
  furnish(items: readonly unknown[], extra?: Block[]) {
    this.solid.set(this.base)
    this.add(extra ?? slots.filter((_, i) => items[i]).map((p) => ({ ...p, w: 0.91, d: 0.91 })))
  }
  private add(blocks: Block[]) {
    for (const b of blocks) {
      const ix0 = Math.ceil((b.x - b.w / 2 - 0.23 + extent) / pitch),
        ix1 = Math.floor((b.x + b.w / 2 + 0.23 + extent) / pitch)
      const iz0 = Math.ceil((b.z - b.d / 2 - 0.23 + extent) / pitch),
        iz1 = Math.floor((b.z + b.d / 2 + 0.23 + extent) / pitch)
      for (let i = Math.max(0, ix0); i <= Math.min(N - 1, ix1); i++)
        for (let j = Math.max(0, iz0); j <= Math.min(N - 1, iz1); j++) this.solid[key(i, j)] = 1
    }
  }
  open(p: Point) {
    return (
      Number.isFinite(p?.x) &&
      Number.isFinite(p?.z) &&
      p.x >= -24 &&
      p.x <= 60 &&
      Math.abs(p.z) <= extent &&
      !this.solid[key(cell(p.x), cell(p.z))]
    )
  }
  clear(a: Point, b: Point) {
    if (!this.open(a) || !this.open(b)) return false
    // Traverse every crossed cell. Fixed-distance samples miss grazing corners,
    // making the remaining route depend on where a saved walk was resumed.
    let x = cell(a.x),
      z = cell(a.z)
    const tx = cell(b.x),
      tz = cell(b.z)
    const dx = b.x - a.x,
      dz = b.z - a.z,
      sx = Math.sign(dx),
      sz = Math.sign(dz)
    while (x !== tx || z !== tz) {
      const fx = x === tx ? Infinity : ((x + sx * 0.5) * pitch - extent - a.x) / dx
      const fz = z === tz ? Infinity : ((z + sz * 0.5) * pitch - extent - a.z) / dz
      if (Math.abs(fx - fz) < 1e-10) {
        if (this.solid[key(x + sx, z)] || this.solid[key(x, z + sz)]) return false
        x += sx
        z += sz
      } else if (fx < fz) x += sx
      else z += sz
      if (this.solid[key(x, z)]) return false
    }
    return true
  }
  private nearest(p: Point) {
    const x = cell(p.x),
      z = cell(p.z)
    for (let d = 0; d < 36; d++) {
      let best = -1,
        score = Infinity
      for (let i = -d; i <= d; i++)
        for (let j = -d; j <= d; j++) {
          if (
            Math.max(Math.abs(i), Math.abs(j)) !== d ||
            x + i < 0 ||
            z + j < 0 ||
            x + i >= N ||
            z + j > 192
          )
            continue
          const k = key(x + i, z + j)
          if (!this.solid[k] && i * i + j * j < score) {
            best = k
            score = i * i + j * j
          }
        }
      if (best !== -1) return best
    }
    return -1
  }
  path(a: Point, b: Point, avoid: Point[] = []): Point[] {
    const src = this.nearest(a),
      end = this.nearest(b)
    if (src < 0 || end < 0) return []
    const target = this.open(b) ? { x: b.x, z: b.z } : coordinate(end)
    const near = avoid.filter((p) => distance(p, a) > 0.5 && distance(p, target) > 0.55)
    const safe = (a: Point, b: Point) => {
      if (!this.clear(a, b)) return false
      const dx = b.x - a.x,
        dz = b.z - a.z
      return near.every((p) => {
        const f = Math.min(
          1,
          Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)),
        )
        return Math.hypot(p.x - a.x - f * dx, p.z - a.z - f * dz) > 0.44
      })
    }
    if (safe(a, target)) return [target]
    const parents = new Int32Array(N * N).fill(-1)
    const cost = new Float32Array(N * N).fill(Infinity)
    const closed = new Uint8Array(N * N)
    cost[src] = 0
    const open = [{ k: src, f: 0 }]
    while (open.length) {
      let idx = 0
      for (let i = 1; i < open.length; i++) if (open[i].f < open[idx].f) idx = i
      const k = open[idx].k
      open[idx] = open[open.length - 1]
      open.pop()
      if (closed[k]) continue
      if (k === end) {
        const route = [target]
        let n = k
        // Keep endpoint cell centres in the candidate list. The first/last
        // diagonal can otherwise cut a corner when a tap is off centre.
        while (n !== src) {
          route.unshift(coordinate(n))
          n = parents[n]
        }
        route.unshift(coordinate(src))
        const result: Point[] = []
        for (let i = 0; i < route.length;) {
          let j = route.length - 1
          while (j > i && !safe(result.at(-1) ?? a, route[j])) j--
          result.push(route[j])
          i = j + 1
        }
        return result
      }
      closed[k] = 1
      const x = k % N,
        z = Math.floor(k / N)
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          if (x + i < 0 || z + j < 0 || x + i >= N || z + j > 192) continue
          const next = key(x + i, z + j)
          if (closed[next] || this.solid[next] || this.solid[k + i] || this.solid[k + j * N]) continue
          const pos = coordinate(next)
          const score =
            cost[k] + (i * j ? 1.414 : 1) + (near.some((p) => distance(p, pos) < 0.47) ? 8 : 0)
          if (score >= cost[next]) continue
          parents[next] = k
          cost[next] = score
          open.push({ k: next, f: score + distance(pos, target) / pitch })
        }
    }
    return []
  }
}
