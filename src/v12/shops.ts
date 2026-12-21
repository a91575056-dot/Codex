// Two full-depth, walk-in shops on Strada Teilor. Coordinate convention
// matches the GLBs: metres, +z towards the street, y=0 on the floor.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Block, Point } from '../v6/nav'

export type Shop = 'cafe' | 'showroom' | 'flora' | 'depot'
export const centre = { flora: 36.5, depot: 52, cafe: 11.55, showroom: -11.55 }
export const destinations = {
  flora: { x: 36.5, z: 0 },
  depot: { x: 52, z: 0 },
  cafe: { x: 12.12, z: -0.48 },
  showroom: { x: -11.55, z: 0.24 },
}
export const shopPeople = {
  barista: { x: 12.24, z: -2.86 },
  guest: { x: 10.99, z: -0.67 },
  waiting: { x: 10.99, z: 0.46 },
  shopper: { x: -10.68, z: -1.18 },
}
export function roomAt({ x, z }: Point): Shop | null {
  if (z < -5.24 || z > 3.43) return null
  return (Object.keys(centre) as Shop[]).find((room) => Math.abs(x - centre[room]) <= 3.55) ?? null
}

const milk = 0xf8e9d3,
  ceramic = 0xfff4db,
  coffee = 0x512b22,
  oak = 0xae7349,
  bronze = 0xd49d58,
  green = 0x33554b,
  jade = 0x224349,
  iron = 0x253231,
  coral = 0xb75538,
  clay = 0x98452d,
  linen = 0xdbc39c,
  ochre = 0xdd9a45
const tau = Math.PI * 2

// Shared lettering, woven rug, prints, and floor. The bottom half contains
// the full floor texture; the top half contains eight 512x256 illustrations.
function atlas() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')!
  let seed = 46
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const disc = (x: number, y: number, r: number, color: string) => {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fillStyle = color
    c.fill()
  }
  const line = (text: string, y: number, size: number, color: string, family = 'Georgia,serif') => {
    c.font = 'bold ' + size + 'px ' + family
    c.fillStyle = color
    c.textAlign = 'center'
    c.fillText(text, 256, y, 480)
  }
  for (let i = 0; i < 8; i++) {
    c.save()
    c.translate((i % 2) * 512, Math.floor(i / 2) * 128)
    c.scale(1, 0.5)
    c.beginPath()
    c.rect(0, 0, 512, 256)
    c.clip()
    if (i >= 6) {
      rect(0, 0, 512, 256, i === 6 ? '#643242' : '#243853')
      line(i === 6 ? 'F L O R A' : 'D O C K   9', 143, 74, '#ffefd0')
      line(i === 6 ? 'BOTANICA   •   07' : 'LOGISTICA   •   09', 202, 24, '#ffd99b', 'Arial')
    } else if (i < 2) {
      rect(0, 0, 512, 256, i ? '#214248' : '#9d412e')
      line(i ? 'F O R M A' : 'Z O R I', 158, i ? 72 : 93, '#fff1cf')
      line(i ? 'M O B I L I E R' : 'C A F E N E A', 211, 25, '#efc78a', 'Arial,sans-serif')
    } else if (i === 2) {
      rect(0, 0, 512, 256, '#182e2b')
      line('CAFEA  •  LAPTE  •  CEAI', 59, 29, '#edc084')
      rect(42, 75, 428, 2, '#d2ae75')
      line('Espresso    /    Cappuccino', 130, 28, '#fff6df')
      line('Latte    /    Filtru    /    Flat white', 180, 25, '#fff6df')
      line('Strada Teilor  05', 225, 20, '#ecac79')
    } else if (i === 3) {
      rect(0, 0, 512, 256, '#dbad72')
      for (let b = 0; b < 5; b++) {
        c.strokeStyle = b % 2 ? '#f4ddad' : '#a34a34'
        c.lineWidth = 3
        c.strokeRect(8 + b * 4, 8 + b * 4, 496 - b * 8, 240 - b * 8)
      }
      for (let x = 0; x < 12; x++)
        for (let y = 0; y < 5; y++) {
          c.save()
          c.translate(53 + x * 37, 51 + y * 38)
          c.rotate(Math.PI / 4)
          rect(-12, -12, 24, 24, (x + y) % 2 ? '#e5cca0' : '#a14a38')
          rect(-6, -6, 12, 12, (x + y) % 2 ? '#36554a' : '#feebc3')
          c.restore()
        }
    } else {
      const warm = i % 2 === 0
      rect(0, 0, 512, 256, '#f4dfbd')
      disc(warm ? 332 : 140, 104, 78, warm ? '#dc7347' : '#e4b257')
      for (let j = 0; j < 4; j++) {
        c.beginPath()
        c.moveTo(-10, 267)
        for (let x = -10; x <= 526; x += 4)
          c.lineTo(
            x,
            130 + j * 35 + 42 * Math.sin(x * 0.01 + j * 0.94 + i) + 9 * Math.cos(x * 0.023 + i),
          )
        c.lineTo(526, 267)
        c.closePath()
        c.fillStyle = ['#e3a969', '#aa563c', '#567261', '#244239'][j]
        c.fill()
      }
    }
    c.restore()
  }
  rect(0, 512, 1024, 512, '#73432c')
  for (let j = 0; j < 32; j++)
    for (let i = -1; i < 8; i++) {
      const x = i * 128 + ((j * 39) % 128),
        y = 512 + j * 16
      rect(x, y, 127, 15.3, 'hsl(' + (26 + rand() * 6) + ' 42% ' + (51 + rand() * 15) + '%)')
      for (let l = 0; l < 30; l++)
        rect(
          x + rand() * 77,
          y + rand() * 15,
          rand() * 50,
          0.55,
          rand() > 0.4 ? '#49251133' : '#ffdda444',
        )
    }
  for (let i = 0; i < 85000; i++)
    rect(rand() * 1024, rand() * 1024, 1, 1, rand() > 0.5 ? '#45230918' : '#fff6eb21')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

type Batch = { v: number[]; n: number[]; uv: number[]; indices: number[]; colors: number[] }
type DrawLayer = 'west' | 'east' | 'back' | 'front' | 'floor' | 'wares' | 'island'
export function createShops(only?: Shop) {
  const group = new T.Group(),
    obstacles: Block[] = []
  group.name = 'Zori și Forma'
  const matte = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 })
  const polished = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.62,
  })
  const textile = new T.MeshStandardMaterial({ vertexColors: true, map: atlas(), roughness: 0.72 })
  const glass = new T.MeshStandardMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    roughness: 0.12,
    metalness: 0.15,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  const glow = new T.MeshStandardMaterial({
    vertexColors: true,
    emissive: 0xffb253,
    emissiveIntensity: 1.1,
  })
  const blocks = new T.BoxGeometry(),
    plane = new T.PlaneGeometry(),
    ball = new T.SphereGeometry(0.5, 8, 6),
    drum = new T.CylinderGeometry(0.5, 0.5, 1, 14),
    cupShape = new T.CylinderGeometry(0.5, 0.33, 1, 12),
    cone = new T.CylinderGeometry(0.18, 0.5, 1, 14)
  const c = new T.Color(),
    t = new T.Object3D(),
    pos = new T.Vector3(),
    normal = new T.Matrix3()
  function build(kind: Shop) {
    const cx = centre[kind],
      cafe = kind === 'cafe',
      floral = kind === 'flora',
      accent = floral ? 0x71394a : kind === 'depot' ? 0x26415d : cafe ? clay : jade
    const shop = new T.Group()
    shop.position.x = cx
    shop.name = floral ? 'Flora' : kind === 'depot' ? 'Dock 9' : cafe ? 'Zori' : 'Forma'
    group.add(shop)
    const layers: Record<DrawLayer, T.Group> = {
      west: new T.Group(),
      east: new T.Group(),
      back: new T.Group(),
      front: new T.Group(),
      floor: new T.Group(),
      wares: new T.Group(),
      island: new T.Group(),
    }
    const work = new Map<DrawLayer, Map<T.Material, Batch>>()
    for (const [key, g] of Object.entries(layers)) {
      g.name = key
      shop.add(g)
      work.set(key as DrawLayer, new Map())
    }
    let layer: DrawLayer = 'floor'
    // Bake local transformations once. One static geometry per material and
    // independently removable wall, no per-frame or per-cup object iteration.
    function part(
      geo: T.BufferGeometry,
      x: number,
      y: number,
      z: number,
      sx: number,
      sy: number,
      sz: number,
      tint: number,
      mat: T.Material = matte,
      rx = 0,
      ry = 0,
      rz = 0,
      tile = -1,
    ) {
      const batches = work.get(layer)!
      if (!batches.has(mat)) batches.set(mat, { v: [], n: [], uv: [], indices: [], colors: [] })
      const b = batches.get(mat)!
      const offset = b.v.length / 3
      t.rotation.set(rx, ry, rz, 'YXZ')
      t.scale.set(sx, sy, sz)
      t.position.set(x, y, z)
      t.updateMatrix()
      normal.getNormalMatrix(t.matrix)
      c.setHex(tint)
      const { position: p, normal: n, uv } = geo.attributes
      for (let j = 0; j < p.count; j++) {
        pos.fromBufferAttribute(p, j).applyMatrix4(t.matrix)
        b.v.push(pos.x, pos.y, pos.z)
        // Cabinet toes and upholstery receive slightly less ambient bounce below.
        const ao = tile !== -1 ? 1 : Math.min(1, 0.72 + Math.max(0, pos.y) * 0.37)
        b.colors.push(c.r * ao, c.g * ao, c.b * ao)
        pos.fromBufferAttribute(n, j).applyNormalMatrix(normal)
        b.n.push(pos.x, pos.y, pos.z)
        if (tile !== -1) {
          const u = uv.getX(j),
            v = uv.getY(j)
          if (tile === 8) b.uv.push(0.004 + u * 0.992, 0.004 + v * 0.492)
          else
            b.uv.push(
              ((tile % 2) + 0.01 + u * 0.98) / 2,
              1 - (Math.floor(tile / 2) + 0.02 + (1 - v) * 0.96) / 8,
            )
        }
      }
      const idx = geo.index
      for (let i = 0; i < (idx?.count ?? p.count); i++) b.indices.push(offset + (idx?.getX(i) ?? i))
    }
    function box(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      k: number,
      m = matte,
      rot = 0,
    ) {
      part(blocks, x, y, z, w, h, d, k, m, 0, rot)
    }
    function soft(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      k: number,
      r = 0.05,
      tilt = 0,
    ) {
      part(new RoundedBoxGeometry(w, h, d, 1, r), x, y, z, 1, 1, 1, k, matte, 0, 0, tilt)
    }
    function cyl(x: number, y: number, z: number, d: number, h: number, k: number, m = matte) {
      part(drum, x, y, z, d, h, d, k, m)
    }
    function print(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      tile: number,
      rot = 0,
      floor = false,
    ) {
      part(plane, x, y, z, w, h, 1, 0xffffff, textile, floor ? -Math.PI / 2 : 0, rot, 0, tile)
    }
    function block(x: number, z: number, w: number, d: number) {
      obstacles.push({ x: x + cx, z, w, d })
    }
    function vase(x: number, y: number, z: number, s: number) {
      part(cupShape, x, y + s * 0.43, z, s * 0.87, s * 0.86, s * 0.87, coral)
      cyl(x, y + 0.88 * s, z, 0.76 * s, 0.05 * s, 0x50382a)
      for (let j = 0; j < 11; j++) {
        const a = j * 2.4,
          l = s * (1.1 + 0.7 * (j % 3)),
          R = 0.17 * l
        part(
          ball,
          x + Math.sin(a) * R,
          y + 0.82 * s + l * 0.4,
          z + Math.cos(a) * R,
          s * 0.45,
          l,
          s * 0.18,
          [0x244536, 0x55764e, 0x799052][j % 3],
          matte,
          0.45,
          a,
        )
      }
    }
    function printFrame(x: number, y: number, z: number, w: number, h: number, tile: number) {
      box(x, y, z, w + 0.11, h + 0.11, 0.05, coffee)
      box(x, y, z + 0.033, w + 0.061, h + 0.061, 0.028, milk)
      print(x, y, z + 0.053, w, h, tile)
    }
    function pendant(x: number, y: number, z: number) {
      cyl(x, (y + 3.85) / 2, z, 0.021, 3.85 - y, iron)
      cyl(x, y + 0.15, z, 0.099, 0.18, bronze, polished)
      part(cone, x, y, z, 0.44, 0.24, 0.44, accent)
      cyl(x, y - 0.115, z, 0.451, 0.033, bronze, polished)
      part(ball, x, y - 0.136, z, 0.29, 0.19, 0.29, ceramic, glow)
    }
    function cup(x: number, y: number, z: number) {
      cyl(x, y + 0.012, z, 0.178, 0.019, ceramic)
      part(cupShape, x, y + 0.067, z, 0.122, 0.094, 0.122, milk)
      cyl(x, y + 0.116, z, 0.094, 0.005, coffee)
      part(new T.TorusGeometry(0.031, 0.008, 5, 10), x + 0.065, y + 0.07, z, 1, 1, 1, milk)
    }
    function chair(x: number, z: number, side: number) {
      soft(x, 0.476, z, 0.518, 0.108, 0.5, green)
      for (const i of [-1, 1])
        for (const j of [-1, 1]) box(x + 0.18 * i, 0.22, z + j * 0.18, 0.045, 0.44, 0.045, coffee)
      for (const i of [-1, 1]) box(x + 0.213 * side, 0.703, z + i * 0.18, 0.043, 0.47, 0.044, oak)
      soft(x + 0.218 * side, 0.831, z, 0.09, 0.22, 0.5, green)
    }
    function island(x: number, z: number) {
      cyl(x, 0.03, z, 0.48, 0.052, iron)
      cyl(x, 0.415, z, 0.079, 0.75, bronze, polished)
      cyl(x, 0.785, z, 0.887, 0.064, oak)
      cyl(x, 0.82, z, 0.894, 0.036, linen)
      vase(x, 0.841, z, 0.138)
      cup(x - 0.25, 0.84, z + 0.04)
      chair(x - 0.695, z, -1)
      chair(x + 0.695, z, 1)
      block(x, z, 1.94, 1)
    }
    function dresser(x: number, z: number, w: number, h: number) {
      box(x, 0.1, z, w - 0.1, 0.2, 0.525, coffee)
      box(x, 0.1 + h * 0.5, z, w, h - 0.18, 0.607, oak)
      box(x, h, z, w + 0.068, 0.072, 0.638, milk)
      const n = Math.ceil(w / 0.62),
        d = w / n
      for (let i = 0; i < n; i++) {
        const u = x - w * 0.5 + (i + 0.5) * d
        box(u, 0.52 * h, z + 0.315, d - 0.032, h - 0.18, 0.041, i % 2 ? 0x905339 : 0x9f6140)
        box(u, 0.812 * h, z + 0.355, 0.179, 0.023, 0.044, bronze, polished)
      }
      block(x, z, w + 0.07, 0.72)
    }
    function lamp(x: number, y: number, z: number) {
      cyl(x, y + 0.034, z, 0.26, 0.056, bronze, polished)
      cyl(x, y + 0.37, z, 0.042, 0.694, iron)
      part(cone, x, y + 0.702, z, 0.5, 0.348, 0.5, milk, glow)
    }
    // Shell. All wall objects live on the corresponding cutaway layer.
    print(0, 0, -0.905, 7.092, 8.654, 8, 0, true)
    layer = 'back'
    box(0, 1.91, -5.17, 7.08, 3.82, 0.14, cafe ? 0xf2d4ad : 0xe8deca)
    block(0, -5.17, 7.08, 0.14)
    box(0, 0.66, -5.068, 6.98, 1.32, 0.07, accent)
    box(0, 1.33, -5.036, 6.97, 0.063, 0.073, bronze, polished)
    for (const s of [-1, 1]) {
      layer = s < 0 ? 'west' : 'east'
      const q = (-Math.PI * s) / 2
      box(3.47 * s, 1.91, -0.836, 0.14, 3.82, 8.482, 0xead2b4)
      box(3.38 * s, 0.64, -0.836, 0.052, 1.28, 8.4, accent)
      box(3.34 * s, 1.289, -0.836, 0.059, 0.049, 8.4, oak)
      block(3.47 * s, -0.836, 0.14, 8.54)
      for (let j = 0; j < 3; j++) {
        const z = -3.58 + j * 2.466
        box(3.366 * s, 2.37, z, 0.065, 1.633, 1.767, oak)
        box(3.326 * s, 2.37, z, 0.03, 1.567, 1.68, milk)
        print(3.298 * s, 2.37, z, 1.48, 1.375, (j % 2) + 4, q)
      }
    }
    // Front façade and roof. The centred recessed doorway is always open.
    layer = 'front'
    box(0, 3.88, -0.89, 7.065, 0.169, 8.68, 0x695949)
    box(0, 3.933, -0.85, 6.69, 0.172, 8.26, 0x403f3d)
    box(0, 3.182, 3.346, 7.07, 1.253, 0.22, accent)
    box(0, 3.806, 3.501, 7.079, 0.148, 0.35, linen)
    box(0, 2.608, 3.49, 7.073, 0.075, 0.23, bronze, polished)
    print(0, 3.188, 3.466, 2.682, 1.068, floral ? 6 : kind === 'depot' ? 7 : cafe ? 0 : 1)
    for (const s of [-1, 1]) {
      box(s * 2.196, 3.176, 3.478, 1.271, 0.029, 0.03, bronze)
      box(s * 2.19, 0.244, 3.351, 2.64, 0.488, 0.192, accent)
      block(s * 2.19, 3.351, 2.64, 0.192)
      box(s * 2.19, 1.52, 3.36, 2.49, 2.017, 0.044, 0x9bcac7, glass)
      for (const d of [0.915, 2.176, 3.43]) {
        box(s * d, 1.282, 3.395, d === 2.176 ? 0.052 : 0.167, 2.561, 0.18, accent)
        box(s * d, 1.287, 3.497, 0.031, 2.498, 0.037, bronze, polished)
      }
      for (const y of [0.48, 2.045]) box(s * 2.16, y, 3.411, 2.405, 0.046, 0.065, accent)
      for (let j = 0; j < 12; j++) {
        const x = s * (1.047 + j * 0.203)
        part(blocks, x, 2.445, 3.797, 0.202, 0.054, 0.877, j % 2 ? accent : linen, matte, 0.233)
        box(x, 2.237, 4.215, 0.202, 0.256, 0.05, j % 2 ? accent : linen)
      }
      cyl(s * 1.487, 3.26, 3.761, 0.034, 0.317, iron)
      box(s * 1.487, 3.423, 3.6, 0.038, 0.044, 0.349, iron)
      part(cone, s * 1.487, 3.146, 3.761, 0.249, 0.165, 0.249, iron)
      cyl(s * 1.487, 3.061, 3.761, 0.223, 0.024, milk, glow)
    }
    layer = 'back'
    if (floral || kind === 'depot') {
      printFrame(0, 2.8, -5.02, 2.96, 1.16, floral ? 6 : 7)
      layer = 'wares'
      const petal = new T.IcosahedronGeometry(0.5, 0)
      function bouquet(x: number, y: number, z: number, s: number, seed: number) {
        vase(x, y, z, s)
        for (let j = 0; j < 4; j++) {
          const a = j * 2.4 + seed,
            px = x + Math.cos(a) * s * 0.61,
            pz = z + Math.sin(a) * s * 0.61,
            py = y + s * (2.28 + 0.36 * Math.sin(j * 3.7 + seed))
          const col = [0xd33a56, 0xffb853, 0xffd8c8, 0xb679b7, 0xfff6ce][
            (seed + Math.floor(j / 4)) % 5
          ]
          cyl(px, py - 0.51 * s, pz, 0.026 * s, 1.02 * s, 0x436844)
          for (let k = 0; k < 3; k++) {
            const q = (k * tau) / 3
            part(
              petal,
              px + s * 0.152 * Math.cos(q),
              py,
              pz + s * 0.152 * Math.sin(q),
              s * 0.46,
              s * 0.28,
              s * 0.32,
              col,
            )
          }
          part(petal, px, py + s * 0.114, pz, 0.215 * s, 0.21 * s, 0.215 * s, 0xeaba43)
        }
      }
      for (const side of [-1, 1]) {
        const x = side * 2.43
        block(x, -4.57, 1.69, 0.79)
        for (const sign of [-1, 1]) box(x + sign * 0.79, 1.52, -4.57, 0.075, 3.04, 0.74, accent)
        for (let j = 0; j < 4; j++) {
          const y = 0.23 + 0.72 * j
          box(x, y, -4.56, 1.6, 0.064, 0.76, oak)
          for (let k = 0; k < 3; k++) {
            const px = x + (k - 1) * 0.49
            if (floral) bouquet(px, y + 0.036, -4.47, 0.22, 3 * j + k)
            else {
              box(
                px,
                y + 0.256,
                -4.55,
                0.452,
                0.45,
                0.61,
                [0xba7947, 0xd69c63, 0xd6b180][(j + k) % 3],
              )
              box(px, y + 0.26, -4.238, 0.083, 0.45, 0.014, 0xffc583)
              box(px + 0.056, y + 0.24, -4.228, 0.235, 0.104, 0.012, milk)
              for (let l = 0; l < 6; l++)
                box(px + 0.023 * l, y + 0.24, -4.218, 0.012, 0.074, 0.008, iron)
            }
          }
        }
        block(2.68 * side, 0.64, 1.02, 2.8)
        for (let k = 0; k < 3; k++) {
          const x = 2.68 * side,
            z = -0.27 + k * 0.9
          if (floral) {
            cyl(x, 0.22, z, 0.82, 0.44, oak)
            bouquet(x, 0.45, z, 0.5, side + 1 + k)
          } else {
            for (let l = 0; l < 3; l++) box(x, 0.12 + l * 0.31, z, 0.82, 0.25, 0.82, oak)
            for (let l = 0; l < 4; l++) box(x, 0.47, z - 0.34 + l * 0.22, 0.844, 0.77, 0.072, accent)
            box(x, 0.89, z, 0.86, 0.06, 0.86, 0xc78644)
          }
        }
        pendant(side * 1.26, 2.77, -1.72)
      }
      dresser(0, -1.78, 3.96, 0.98)
      box(0, 1, -1.78, 4.1, 0.085, 0.95, milk)
      if (floral) {
        bouquet(-1.3, 1.05, -1.72, 0.31, 2)
        bouquet(-0.48, 1.05, -1.72, 0.24, 1)
        vase(1.67, 1.05, -1.78, 0.21)
      } else
        for (let i = 0; i < 3; i++) box(-1.55 + i * 0.59, 1.28, -1.78, 0.54, 0.46, 0.54, 0xd59859)
      box(1, 1.3, -1.8, 0.6, 0.42, 0.08, iron)
      box(1, 1.3, -1.752, 0.51, 0.32, 0.016, 0x8cb6ac, glow)
      box(1, 1.1, -1.8, 0.13, 0.176, 0.13, iron)
    } else if (cafe) {
      printFrame(0, 2.599, -5.024, 2.795, 1.48, 2)
      for (const s of [-1, 1]) {
        const x = 2.388 * s
        for (let j = 0; j < 3; j++) {
          const y = 1.414 + j * 0.59
          box(x, y, -4.834, 1.511, 0.07, 0.436, oak)
          for (let n = 0; n < 5; n++) {
            const k = x - 0.53 + n * 0.266
            cyl(k, y + 0.209, -4.831, 0.177, 0.347, [milk, coral, green, linen][(n + j) % 4])
            cyl(k, y + 0.396, -4.831, 0.191, 0.044, bronze, polished)
          }
        }
      }
      layer = 'wares'
      dresser(0, -4.617, 6.283, 0.987)
      vase(-2.853, 1.023, -4.578, 0.36)
      vase(2.865, 1.023, -4.586, 0.343)
      // Coffee grinders and stacked porcelain.
      for (const x of [-1.95, -1.42]) {
        soft(x, 1.265, -4.655, 0.34, 0.476, 0.364, iron)
        part(cupShape, x, 1.682, -4.649, 0.366, 0.421, 0.366, coffee)
        cyl(x, 1.91, -4.649, 0.389, 0.045, iron)
        box(x, 1.286, -4.381, 0.151, 0.059, 0.196, bronze, polished)
      }
      for (let j = 0; j < 6; j++)
        for (let k = 0; k < 3; k++)
          cyl(0.85 + 0.21 * j, 1.093 + k * 0.098, -4.574, 0.17, 0.096, ceramic)
      // Copper-fluted stone island with a recessed service zone.
      layer = 'island'
      block(0, -1.698, 4.258, 0.857)
      box(0, 0.506, -1.698, 4.115, 1.012, 0.788, coffee)
      for (let i = 0; i < 40; i++)
        box(-1.964 + i * 0.1, 0.521, -1.289, 0.07, 0.917, 0.058, i % 2 ? oak : 0x935633)
      box(0, 1.02, -1.698, 4.272, 0.125, 0.878, ceramic)
      box(0, 0.089, -1.237, 4.111, 0.043, 0.029, bronze, polished)
      // Two-group espresso machine with steam wand, gauges and cup rails.
      soft(-1.206, 1.177, -1.71, 1.284, 0.187, 0.573, iron)
      soft(-1.206, 1.514, -1.838, 1.259, 0.585, 0.341, clay)
      soft(-1.206, 1.738, -1.693, 1.317, 0.257, 0.604, clay)
      box(-1.206, 1.579, -1.53, 1.177, 0.07, 0.232, bronze, polished)
      for (const s of [-1, 1]) {
        const x = -1.206 + s * 0.223
        cyl(x, 1.517, -1.495, 0.139, 0.104, iron)
        box(x + s * 0.104, 1.495, -1.45, 0.237, 0.049, 0.056, iron)
        cup(x, 1.27, -1.536)
        part(drum, x, 1.742, -1.384, 0.146, 0.047, 0.146, bronze, polished, Math.PI / 2)
        part(drum, x, 1.742, -1.352, 0.111, 0.021, 0.111, ceramic, matte, Math.PI / 2)
        part(blocks, x, 1.758, -1.334, 0.009, 0.053, 0.011, iron, matte, 0, 0, 0.46 * s)
      }
      cyl(-0.601, 1.411, -1.463, 0.028, 0.371, bronze, polished)
      for (let i = 0; i < 4; i++) cyl(-1.632 + i * 0.252, 1.949, -1.718, 0.171, 0.16, milk)
      cup(0.397, 1.083, -1.516)
      cup(-0.086, 1.083, -1.606)
      vase(1.894, 1.083, -1.664, 0.24)
      cyl(1.217, 1.242, -1.676, 0.065, 0.317, iron)
      part(blocks, 1.217, 1.459, -1.676, 0.525, 0.351, 0.057, iron, matte, -0.26)
      part(blocks, 1.217, 1.468, -1.631, 0.481, 0.293, 0.026, jade, matte, -0.26)
      for (const side of [-1, 1]) {
        island(side * 2.156, 1.868)
        pendant(2.176 * side, 2.652, 1.868)
      }
    } else {
      printFrame(-1.872, 2.298, -5.023, 2.133, 1.55, 5)
      printFrame(0.134, 2.298, -5.023, 1.298, 1.55, 4)
      layer = 'wares'
      dresser(1.979, -4.616, 2.196, 0.89)
      for (const y of [1.623, 2.405, 3.188]) box(1.991, y, -4.767, 2.286, 0.067, 0.435, oak)
      for (const x of [0.907, 2.054, 3.081]) box(x, 2.015, -4.758, 0.064, 2.462, 0.427, oak)
      for (let n = 0; n < 7; n++) {
        const h = 0.3 + 0.18 * Math.sin(n)
        box(
          1.066 + n * 0.122,
          1.666 + h / 2,
          -4.754,
          0.086,
          h,
          0.272,
          [green, clay, ochre, linen][n % 4],
        )
      }
      vase(2.548, 1.664, -4.73, 0.29)
      vase(1.584, 2.441, -4.747, 0.24)
      lamp(2.511, 0.934, -4.58)
      layer = 'island'
      // Modular lounge, woven rug, matching side tables.
      print(-1.241, 0.012, -2.739, 3.766, 3.484, 3, 0, true)
      block(-1.28, -3.719, 3.339, 1.225)
      for (const x of [-2.665, 0.083])
        for (const z of [-4.113, -3.23]) cyl(x, 0.129, z, 0.096, 0.258, coffee)
      soft(-1.28, 0.287, -3.719, 3.323, 0.252, 1.14, green)
      for (const x of [-2.796, 0.238]) soft(x, 0.641, -3.719, 0.306, 0.743, 1.151, green, 0.119)
      for (let i = 0; i < 3; i++) {
        const x = -2.196 + 0.916 * i
        soft(x, 0.491, -3.593, 0.91, 0.231, 0.854, 0x748473, 0.103)
        soft(x, 0.855, -4.057, 0.906, 0.785, 0.381, 0x637664, 0.123)
      }
      soft(-2.329, 0.834, -3.652, 0.588, 0.537, 0.247, ochre, 0.085, 0.25)
      soft(-1.915, 0.845, -3.641, 0.528, 0.537, 0.247, milk, 0.09, -0.15)
      soft(-0.187, 0.828, -3.649, 0.501, 0.527, 0.262, coral, 0.085, -0.31)
      block(-1.24, -2.104, 1.775, 0.824)
      for (const x of [-1.88, -0.604])
        for (const z of [-2.36, -1.849]) cyl(x, 0.227, z, 0.068, 0.455, coffee)
      soft(-1.24, 0.498, -2.104, 1.775, 0.111, 0.824, oak)
      vase(-1.723, 0.556, -2.109, 0.246)
      box(-0.821, 0.602, -2.172, 0.452, 0.099, 0.296, milk, matte, 0.31)
      box(-0.868, 0.691, -2.165, 0.441, 0.075, 0.325, coral, matte, -0.21)
      block(2.395, -2.202, 1.386, 1.113)
      soft(2.395, 0.355, -2.202, 1.33, 0.477, 1.099, coral, 0.139)
      soft(2.395, 0.804, -2.619, 1.33, 0.846, 0.369, clay, 0.132)
      for (const side of [-1, 1]) {
        soft(2.395 + 0.544 * side, 0.668, -2.15, 0.259, 0.515, 0.986, clay, 0.104)
        cyl(2.395 + 0.471 * side, 0.079, -2.053, 0.108, 0.158, bronze, polished)
      }
      soft(2.395, 0.831, -2.287, 0.55, 0.558, 0.235, milk, 0.077, 0.17)
      dresser(-2.254, 1.879, 1.992, 0.924)
      lamp(-2.866, 0.961, 1.882)
      vase(-1.845, 0.961, 1.886, 0.257)
      island(2.122, 1.708)
      pendant(2.127, 2.623, 1.702)
      pendant(-1.233, 2.93, -2.125)
    }
    for (const [key, batches] of work) {
      for (const [mat, b] of batches) {
        const geo = new T.BufferGeometry()
        geo.setAttribute('position', new T.Float32BufferAttribute(b.v, 3))
        geo.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3))
        geo.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3))
        if (b.uv.length) geo.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2))
        geo.setIndex(b.indices)
        const mesh = new T.Mesh(geo, mat)
        mesh.name = kind + ' · ' + key
        if (key === 'wares' || key === 'island' || (key === 'front' && mat === textile))
          mesh.userData.place = kind
        mesh.castShadow = (key === 'wares' || key === 'island') && mat !== glow && mat !== textile
        mesh.receiveShadow = mat !== glow && mat !== glass
        layers[key].add(mesh)
      }
    }
    return { kind, cx, shop, layers }
  }
  const rooms = only ? [build(only)] : [build('cafe'), build('showroom'), build('flora'), build('depot')]
  function update(night: number, active: Shop | null, camera: T.Vector3, level = 0, target?: Point) {
    glow.emissiveIntensity = 0.79 + night * 2.35
    textile.emissive.setRGB(0.044 * night, 0.032 * night, 0.018 * night)
    for (const { kind, cx, layers, shop } of rooms) {
      const inside = active === kind
      const x = camera.x - cx
      // If the sight line reaches the player through the neighbour's roof,
      // remove the neighbour, never the playable interior.
      const p = target ?? (active ? destinations[active] : { x: 0, z: 0 })
      const dist = Math.hypot(cx - p.x, p.z + 0.905)
      const vx = camera.x - p.x,
        vz = camera.z - p.z
      let obscures = false
      if (!inside)
        for (let i = 1; i <= 12; i++) {
          const t = i / 12
          if (
            Math.abs(p.x + vx * t - cx) < 3.58 &&
            p.z + vz * t > -5.29 &&
            p.z + vz * t < 3.46 &&
            camera.y * t < 4.15
          ) {
            obscures = true
            break
          }
        }
      shop.visible = true
      layers.front.visible = !inside && !obscures
      layers.east.visible = (!inside && !obscures) || x < 3.29
      layers.west.visible = (!inside && !obscures) || x > -3.29
      layers.back.visible = (!inside && !obscures) || camera.z > -5.035
      layers.wares.visible = layers.back.visible
      layers.island.visible = true
    }
  }
  return { group, obstacles, update }
}
