import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { slots } from './nav'
import { dayLength, type Game } from './business'

export const finishes = [
  { name: 'Brad', color: 0x164839 },
  { name: 'Teracotă', color: 0x95432e },
  { name: 'Indigo', color: 0x253c60 },
  { name: 'Trufă', color: 0x543125 },
]
const clamp = T.MathUtils.clamp
const smooth = T.MathUtils.smoothstep
export function skyAt(seconds: number) {
  const hour = (6 + (24 * (seconds % dayLength)) / dayLength) % 24
  const night = 1 - smooth(hour, 4.55, 6.65) + smooth(hour, 17.55, 20.4)
  const dawn = clamp(1 - Math.abs(hour - 6.15) / 2.7, 0, 1)
  const dusk = clamp(1 - Math.abs(hour - 18.5) / 2.7, 0, 1)
  return { hour, night, warm: Math.max(dawn, dusk) }
}
// A constant sun azimuth keeps the light-space basis stationary. Project the
// moving focus onto that basis and snap to complete shadow texels, including
// during an orbit. Recenter depth only at district transitions.
export class Daylight {
  private right = new T.Vector3()
  private up = new T.Vector3()
  private axis = new T.Vector3(5.6, 8.6, 5.3).normalize()
  private target = new T.Vector3()
  private color = new T.Color()
  private sky = new T.Color()
  private fog = new T.FogExp2(0xd9e2df, 0.024)
  private house = new T.PointLight(0xffc382, 1, 9, 1.65)
  private fill = new T.PointLight(0xffdfaa, 1, 8, 1.75)
  private street = new T.PointLight(0xffc189, 1, 8, 1.6)
  private spot = new T.Vector3()
  constructor(
    private scene: T.Scene,
    private sun: T.DirectionalLight,
    private hemi: T.HemisphereLight,
  ) {
    this.right.crossVectors(new T.Vector3(0, 1, 0), this.axis).normalize()
    this.up.crossVectors(this.axis, this.right)
    scene.background = this.sky
    scene.fog = this.fog
    this.house.position.set(-0.48, 3.27, 0.68)
    this.fill.position.set(11.48, 2.96, -0.6)
    scene.add(this.house, this.fill, this.street)
  }
  update(time: number, focus: T.Vector3, exterior: boolean) {
    const { night: n, warm } = skyAt(time)
    const light = this.sun
    const shade = (color: T.Color, day: number, dark: number) =>
      color.setHex(day).lerp(this.color.setHex(dark), n)
    shade(this.sky, 0xd5e9f0, 0x273150).lerp(this.color.setHex(0xf4b691), warm * 0.34)
    this.fog.color.copy(this.sky)
    this.fog.density = 0.021 + 0.007 * n + 0.005 * warm
    shade(light.color, 0xfff0dc, 0x9bbafa).lerp(this.color.setHex(0xffbc7a), warm * 0.57)
    light.intensity = (2.72 - 0.52 * warm) * (1 - n) + 0.47 * n
    shade(this.hemi.color, 0xe8f5ff, 0x8da8e6)
    shade(this.hemi.groundColor, 0xffd2a0, 0x9a6a82)
    this.hemi.intensity = 1.05 - 0.33 * n
    this.scene.environmentIntensity = 0.45 - 0.285 * n
    this.house.intensity = 3 + n * 17 + warm * 1.4
    this.fill.position.x = focus.x > 44 ? 52 : focus.x > 25 ? 36.5 : focus.x < -4 ? -11.48 : 11.48
    this.fill.intensity = 2.75 + 19 * n
    const nearest = [-19.04, -8.37, 8.94, 18.01, 28.8, 31.1, 39.8, 46.3, 54.9, 58.7].reduce((a, b) =>
      Math.abs(b - focus.x) < Math.abs(a - focus.x) ? b : a,
    )
    this.spot.set(nearest, 3.38, 7.43)
    this.street.position.copy(this.spot)
    this.street.intensity = n * 33 * Math.max(0, 1 - this.spot.distanceTo(focus) / 10)
    const texel = 24 / light.shadow.mapSize.width
    const snap = (n: number) => Math.round(n / texel) * texel
    this.target.set(0, 0, 0)
    if (exterior) {
      this.target.addScaledVector(this.right, snap(focus.dot(this.right)))
      this.target.addScaledVector(this.up, snap(focus.dot(this.up)))
      this.target.addScaledVector(this.axis, Math.round(focus.dot(this.axis) / 6) * 6)
    }
    light.target.position.copy(this.target)
    light.position.copy(this.target).addScaledVector(this.axis, 24)
    return n
  }
}

// Bake each complete purchasable object into a single buffer with shared material.
function piece(name: string) {
  const shapes: T.BufferGeometry[] = []
  function add(
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    if (g.index) g = g.toNonIndexed()
    g.rotateZ(rz).rotateX(rx).rotateY(ry).translate(x, y, z)
    const tint = new T.Color(c),
      p = g.attributes.position
    const colors = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) tint.toArray(colors, i * 3)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    shapes.push(g)
  }
  const leg = (x: number, z: number, h: number) =>
    add(new T.CylinderGeometry(0.022, 0.014, h, 10), 0x513628, x, h / 2, z)
  const oak = 0x9e6441,
    brass = 0xd6a160
  if (name === 'plant') {
    const profile = [
      [0.01, 0.01],
      [0.175, 0.01],
      [0.186, 0.045],
      [0.23, 0.295],
      [0.234, 0.31],
      [0.21, 0.316],
      [0.197, 0.235],
      [0.005, 0.235],
    ]
    add(
      new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        28,
      ),
      0xad5836,
      0,
      0,
      0,
    )
    for (let i = 0; i < 4; i++)
      add(
        new T.TorusGeometry(0.186 + i * 0.011, 0.006, 5, 30),
        0xe5af76,
        0,
        0.046 + i * 0.066,
        0,
        Math.PI / 2,
      )
    for (let i = 0; i < 22; i++) {
      const a = i * 2.3999,
        h = 0.94 - 0.024 * i
      const leaf = new T.SphereGeometry(1, 9, 10)
      const p = leaf.attributes.position
      for (let j = 0; j < p.count; j++) {
        const f = 0.5 + 0.5 * p.getY(j)
        p.setXYZ(
          j,
          p.getX(j) * (0.065 + 0.04 * f),
          f * h,
          0.38 * f * f + p.getZ(j) * 0.015 - 0.055 * p.getX(j) ** 2,
        )
      }
      leaf.computeVertexNormals()
      add(leaf, [0x467148, 0x245334, 0x4b803d, 0x6b8c47][i % 4], 0, 0.25, 0, 0, a)
    }
  } else if (name === 'table') {
    for (let i = 0; i < 4; i++)
      leg(Math.cos((i * Math.PI) / 2) * 0.26, Math.sin((i * Math.PI) / 2) * 0.26, 0.72)
    add(new T.CylinderGeometry(0.434, 0.414, 0.058, 36), oak, 0, 0.735, 0)
    add(new T.TorusGeometry(0.432, 0.007, 6, 40), brass, 0, 0.74, 0, Math.PI / 2)
    for (let i = 0; i < 2; i++) {
      const x = i ? 0.2 : -0.2
      add(new T.CylinderGeometry(0.12, 0.09, 0.014, 24), 0xf5e3c1, x, 0.78, 0.015)
      add(new T.CylinderGeometry(0.059, 0.041, 0.097, 24), 0xf1eadf, x, 0.831, 0.015)
      add(new T.CylinderGeometry(0.05, 0.05, 0.005, 24), 0x693319, x, 0.88, 0.015)
      add(new T.TorusGeometry(0.036, 0.008, 8, 12), 0xf1eadf, x + 0.06, 0.827, 0.015)
    }
  } else {
    for (const x of [-0.16, 0.16]) for (const z of [-0.4, 0.4]) leg(x, z, 1.44)
    for (let j = 0; j < 4; j++) {
      const y = 0.18 + j * 0.4
      add(new T.BoxGeometry(0.44, 0.048, 0.9), oak, 0, y, 0)
      for (let i = 0; i < 4; i++) {
        const z = i * 0.205 - 0.3
        add(
          new T.CylinderGeometry(0.086, 0.073, 0.21, 10),
          [0x264843, 0xefcc93, 0xcc7044][(j + i) % 3],
          0,
          y + 0.135,
          z,
        )
        add(new T.BoxGeometry(0.012, 0.073, 0.094), 0xf3dec4, -0.081, y + 0.14, z)
        add(new T.CylinderGeometry(0.09, 0.09, 0.024, 10), brass, 0, y + 0.25, z)
      }
    }
  }
  return mergeGeometries(shapes, false)
}
export function createFurnishings() {
  const group = new T.Group(),
    mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.61 })
  const objects = ['plant', 'table', 'shelf'].map((name) => {
    const mesh = new T.Mesh(piece(name), mat)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.name = name
    mesh.visible = false
    group.add(mesh)
    return mesh
  })
  return {
    group,
    update(g: Game) {
      for (const mesh of objects) {
        const index = g.furniture.findIndex((v) => v === mesh.name)
        mesh.visible = index >= 0
        if (index >= 0) {
          const p = g.plus.spots[index]
          mesh.position.set(p.x, 0.01, p.z)
          mesh.rotation.y = (p.r * Math.PI) / 2
        }
      }
    },
  }
}
