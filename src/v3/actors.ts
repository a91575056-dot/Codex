import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { styleHuman } from './pose'
import type { Motion, Walker } from './session'

function contact() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const c = canvas.getContext('2d')!,
    g = c.createRadialGradient(48, 48, 2, 48, 48, 48)
  g.addColorStop(0, 'rgba(29,17,13,.71)')
  g.addColorStop(0.48, 'rgba(44,26,15,.27)')
  g.addColorStop(1, 'rgba(53,27,12,0)')
  c.fillStyle = g
  c.fillRect(0, 0, 96, 96)
  return new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  })
}
const cloth = new T.MeshStandardMaterial({ roughness: 0.75, vertexColors: true })
const contactMat = contact(),
  quad = new T.PlaneGeometry(1.08, 0.82)
const shapes = new Map<number, T.BufferGeometry>()
// Blender exports separate parts for re-colouring. After tailoring, collapse them
// to one skinned draw per person, retaining joint indices, weights and normals.
function fitCostume(root: T.Object3D, variant: number) {
  const parts: T.SkinnedMesh[] = []
  root.traverse((c) => {
    if (c instanceof T.SkinnedMesh && c.visible) parts.push(c)
  })
  if (!parts.length) return
  let shape = shapes.get(variant)
  if (!shape) {
    const elements = parts.map((m) => {
      const geo = m.geometry.clone(),
        color = (m.material as T.MeshStandardMaterial).color
      const n = geo.getAttribute('position').count
      const colors = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) color.toArray(colors, i * 3)
      geo.setAttribute('color', new T.BufferAttribute(colors, 3))
      return geo
    })
    shape = mergeGeometries(elements, false)
    if (!shape) return
    shapes.set(variant, shape)
  }
  parts[0].geometry = shape
  parts[0].material = cloth
  parts[0].frustumCulled = false
  for (const mesh of parts.slice(1)) mesh.visible = false
}
// Build one shared mesh per recipe. Scoring, lamination and the crust use
// vertex colours so a product in the hand costs just one draw call.
function foodMesh(recipe: number) {
  const pieces: T.BufferGeometry[] = []
  function lump(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    hex: number,
    spin = 0,
  ) {
    const part = new T.SphereGeometry(1, 12, 8).scale(rx, ry, rz).rotateY(spin).translate(x, y, z)
    const p = part.getAttribute('position'),
      colors = new Float32Array(3 * p.count),
      col = new T.Color(hex)
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        v = p.getY(i),
        h = p.getZ(i)
      const cuts =
        (recipe === 0 || recipe === 3) &&
        Math.abs(Math.sin((u - h * 0.32) * 34)) < 0.25 &&
        v > ry * 0.55
      col
        .clone()
        .multiplyScalar(cuts ? 1.85 : 1.05 - 0.25 * (v / ry))
        .toArray(colors, 3 * i)
    }
    part.setAttribute('color', new T.BufferAttribute(colors, 3))
    pieces.push(part)
  }
  switch (recipe) {
    case 0:
      lump(0, 0, 0, 0.164, 0.082, 0.115, 0xc87a32)
      break
    case 1:
      for (let i = -4; i <= 4; i++) {
        const size = 1 - 0.15 * Math.abs(i)
        lump(
          0.029 * i,
          -0.015,
          0.004 * i * i,
          0.039 * size,
          0.05 * size,
          0.064 * size,
          i % 2 ? 0xd68133 : 0xefaa4b,
          i * 0.14,
        )
      }
      break
    case 2:
      lump(0, -0.02, 0, 0.089, 0.056, 0.089, 0xb76326)
      for (let i = 0; i < 6; i++)
        lump(
          0.041 * Math.cos(i * 1.047),
          0.003,
          0.041 * Math.sin(i * 1.047),
          0.057,
          0.045,
          0.057,
          0xe3983f,
        )
      lump(0, 0.042, 0, 0.054, 0.043, 0.054, 0xc07129)
      break
    case 3:
      lump(0, -0.018, 0, 0.222, 0.046, 0.048, 0xe1a354, 0.14)
      break
    case 4:
      for (let i = -1; i <= 1; i++) lump(0.05 * i, -0.019, 0, 0.054, 0.055, 0.092, 0xdf8d42)
      for (const side of [-1, 1]) lump(0.043 * side, -0.02, 0, 0.018, 0.018, 0.098, 0x4b2415)
      break
    case 5:
      for (let i = -2; i <= 2; i++)
        for (let j = -2; j <= 2; j++)
          lump(0.034 * i, -0.03, 0.033 * j, 0.04, 0.035, 0.038, (i + j) % 2 ? 0x4e2516 : 0x60301e)
  }
  return mergeGeometries(pieces, false)
}
const productsInHand = Array.from({ length: 6 }, (_, i) => foodMesh(i))

const handleGeo = new T.CylinderGeometry(0.022, 0.022, 0.52, 12)
const breadMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 })
const pinMat = new T.MeshStandardMaterial({ color: 0xcd8a50 })
const panMat = new T.MeshStandardMaterial({ color: 0x343b39, metalness: 0.76, roughness: 0.39 })
const panGeo = new T.BoxGeometry(0.4, 0.021, 0.35)
export class Actor {
  root = new T.Group()
  model: T.Object3D
  mixer: T.AnimationMixer
  clips = new Map<string, T.AnimationAction>()
  last = ''
  tool = new T.Group()
  pin = new T.Mesh(handleGeo, pinMat)
  pan = new T.Mesh(panGeo, panMat)
  loaf = new T.Mesh(productsInHand[0], breadMat)
  constructor(gltf: GLTF, variant: number) {
    const human = (this.model = clone(gltf.scene))
    styleHuman(human, variant)
    fitCostume(human, variant)
    const shadow = new T.Mesh(quad, contactMat)
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = 0.016
    this.root.add(shadow, human)
    const hand = human.getObjectByName('HandR')
    this.tool.position.set(0, -0.08, 0.02)
    this.pin.rotation.z = Math.PI / 2
    this.pin.position.x = 0.11
    this.pan.position.set(0.11, 0, 0.09)
    this.loaf.position.set(0.11, 0.078, 0.09)
    this.tool.add(this.loaf, this.pin, this.pan)
    if (variant < 3) hand?.add(this.tool)
    this.mixer = new T.AnimationMixer(human)
    for (const clip of gltf.animations) this.clips.set(clip.name, this.mixer.clipAction(clip))
    this.pose('idle')
    this.mixer.update(variant * 0.32)
  }
  pose(name: Motion) {
    if (name === this.last) return
    const action = this.clips.get(name) ?? this.clips.get('idle')!
    this.clips.get(this.last)?.fadeOut(0.16)
    action
      .reset()
      .fadeIn(this.last ? 0.17 : 0.001)
      .play()
    this.last = name
    this.loaf.visible = name === 'bake' || name === 'serve'
    this.pin.visible = name === 'mix'
    this.pan.visible = name === 'bake'
    this.root.userData.pose = name
  }
  sync(w: Walker, dt: number, product?: number) {
    if (product !== undefined) this.loaf.geometry = productsInHand[product]
    this.root.visible = true
    this.root.position.set(w.x, 0.01, w.z)
    this.root.rotation.y = w.yaw
    this.pose(w.motion)
    this.mixer.update(dt)
  }
}
