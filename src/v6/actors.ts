import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { styleHuman, tailor } from './pose'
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
const cloth = new T.MeshStandardMaterial({
  roughness: 0.75,
  vertexColors: true,
})
const contactMat = contact(),
  quad = new T.PlaneGeometry(1.08, 0.82)
const shapes = new Map<number, T.BufferGeometry>()
// Blender exports separate parts for re-colouring. After tailoring, collapse them
// to one skinned draw per person, retaining joint indices, weights and normals.
function fitCostume(root: T.Object3D, variant: number, key = variant) {
  const parts: T.SkinnedMesh[] = []
  root.traverse((c) => {
    if (c instanceof T.SkinnedMesh && c.visible) parts.push(c)
  })
  if (!parts.length) return
  let shape = shapes.get(key)
  if (!shape) {
    const elements = parts.map((m) => {
      const geo = m.geometry.clone(),
        color = (m.material as T.MeshStandardMaterial).color
      const colors = tailor(geo, variant, (m.material as T.MeshStandardMaterial).name, color)
      geo.setAttribute('color', new T.BufferAttribute(colors, 3))
      return geo
    })
    shape = mergeGeometries(elements, false)
    if (!shape) return
    shapes.set(key, shape)
  }
  parts[0].geometry = shape
  parts[0].material = cloth
  parts[0].frustumCulled = false
  for (const mesh of parts.slice(1)) mesh.visible = false
  return parts[0]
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

// A single turned beech pin including both narrow handles.
const handleGeo = new T.LatheGeometry(
  [
    [0, -0.233],
    [0.014, -0.232],
    [0.016, -0.216],
    [0.011, -0.132],
    [0.035, -0.126],
    [0.041, -0.116],
    [0.041, 0.116],
    [0.035, 0.126],
    [0.011, 0.132],
    [0.016, 0.216],
    [0.014, 0.232],
    [0, 0.233],
  ].map(([r, y]) => new T.Vector2(r, y)),
  14,
)
const cupGeo = new T.LatheGeometry(
  [
    [0.001, 0],
    [0.036, 0],
    [0.041, 0.009],
    [0.053, 0.106],
    [0.051, 0.115],
    [0.047, 0.115],
    [0.045, 0.107],
    [0.037, 0.01],
    [0.001, 0.01],
  ].map(([r, y]) => new T.Vector2(r, y)),
  18,
)
const cupMat = new T.MeshStandardMaterial({ color: 0xf8e5be, roughness: 0.36 })
export type Gesture = 'look' | 'talk' | 'cheer'

const breadMat = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.86,
})
const pinMat = new T.MeshStandardMaterial({ color: 0xcd8a50 })
const panMat = new T.MeshStandardMaterial({
  color: 0x343b39,
  metalness: 0.76,
  roughness: 0.39,
})
const panGeo = new T.BoxGeometry(0.4, 0.021, 0.35)
// Baked garment/accessory silhouettes are parented to the existing animation rig.
const accessoryMaterials = new Map<number, T.MeshStandardMaterial>()
function detail(
  parent: T.Object3D | undefined,
  geo: T.BufferGeometry,
  color: number,
  p: number[],
  rot = 0,
) {
  if (!parent) {
    geo.dispose()
    return
  }
  let m = accessoryMaterials.get(color)
  if (!m) {
    m = new T.MeshStandardMaterial({ color, roughness: 0.88 })
    accessoryMaterials.set(color, m)
  }
  const mesh = new T.Mesh(geo, m)
  mesh.position.set(p[0], p[1], p[2])
  mesh.rotation.z = rot
  parent.add(mesh)
}
function makeStudioDetails(model: T.Object3D, costume: number) {
  const head = model.getObjectByName('Head'),
    chest = model.getObjectByName('Chest')
  if (costume === 40 || costume === 42) {
    // Contrasting rolled canvas and a baker's towel / kraft pouch, not a mascot hat.
    if (costume === 40) {
      detail(chest, new T.BoxGeometry(0.125, 0.205, 0.024), 0xc0af94, [0.155, -0.32, 0.146], 0.12)
      detail(chest, new T.BoxGeometry(0.104, 0.013, 0.026), 0x6a5844, [0.15, -0.39, 0.146], 0.12)
    } else {
      detail(chest, new T.BoxGeometry(0.099, 0.112, 0.026), 0xb99a6f, [0.134, -0.268, 0.14], -0.07)
    }
  }
  if (costume === 41) {
    detail(
      head,
      new T.SphereGeometry(1, 14, 9).scale(0.108, 0.042, 0.109),
      0xb1a185,
      [0, 0.134, -0.014],
    )
    detail(head, new T.BoxGeometry(0.045, 0.102, 0.036), 0xa28b71, [0.075, 0.075, -0.088], -0.31)
    for (const side of ['L', 'R']) {
      const hand = model.getObjectByName('Hand' + side)
      detail(
        hand,
        new T.SphereGeometry(1, 12, 9).scale(0.058, 0.09, 0.041),
        0x79543c,
        [0, -0.041, 0],
      )
      detail(hand, new T.CylinderGeometry(0.052, 0.056, 0.074, 12), 0x574333, [0, 0.029, 0])
    }
  }
  if (costume === 43 || costume === 44) {
    if (costume === 43) {
      detail(
        head,
        new T.SphereGeometry(1, 14, 10).scale(0.106, 0.095, 0.117),
        0x555852,
        [0, 0.125, -0.015],
      )
      detail(head, new T.CylinderGeometry(0.107, 0.11, 0.031, 18), 0x444841, [0, 0.094, -0.017])
    }
    const hand = model.getObjectByName('HandL')
    detail(
      hand,
      new T.BoxGeometry(0.177, 0.224, 0.075),
      costume === 43 ? 0x3b5264 : 0xa49263,
      [0, -0.21, 0.016],
      -0.11,
    )
    for (const x of [-0.055, 0.055])
      detail(hand, new T.BoxGeometry(0.016, 0.091, 0.029), 0x625f50, [x, -0.087, 0.024], -0.11)
  }
}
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
  private right!: T.Object3D
  private left!: T.Object3D
  private palm = new T.Vector3()
  private center = new T.Vector3()
  private skin?: T.SkinnedMesh
  private far = false
  private costume: number
  private cup = new T.Mesh(cupGeo, cupMat)
  constructor(
    gltf: GLTF,
    private variant: number,
    private street: GLTF,
    costume = variant,
  ) {
    this.costume = costume
    const human = (this.model = clone(gltf.scene))
    styleHuman(human, costume)
    this.skin = fitCostume(human, costume)
    if (costume >= 40 && costume <= 46) makeStudioDetails(human, costume)
    const shadow = new T.Mesh(quad, contactMat)
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = 0.016
    this.root.add(shadow, human)
    this.right = human.getObjectByName('HandR')!
    this.left = human.getObjectByName('HandL')!
    this.pin.rotation.z = Math.PI / 2
    this.loaf.position.y = 0.083
    this.tool.add(this.loaf, this.pin, this.pan, this.cup)
    if (variant < 3 || variant >= 9 || (costume >= 40 && costume <= 42)) this.root.add(this.tool)
    this.mixer = new T.AnimationMixer(human)
    for (const clip of gltf.animations) this.clips.set(clip.name, this.mixer.clipAction(clip))
    this.pose('idle')
    this.mixer.update(variant * 0.32)
  }
  pose(name: Motion | Gesture) {
    if (name === this.last) return
    const action = this.clips.get(name) ?? this.clips.get('idle')!
    this.clips.get(this.last)?.fadeOut(0.16)
    action
      .reset()
      .fadeIn(this.last ? 0.17 : 0.001)
      .play()
    this.last = name
    const barista = this.variant === 9
    this.loaf.visible = !barista && (name === 'bake' || name === 'serve')
    this.cup.visible = barista && name === 'serve'
    this.pin.visible = name === 'mix'
    this.pan.visible = name === 'bake'
    this.tool.visible =
      this.loaf.visible || this.pin.visible || this.pan.visible || this.cup.visible
    this.root.userData.pose = name
  }
  // A two-handed tray stays level while the wrists roll. Use palm centres
  // in actor space so changes of direction never affect the prop offset.
  private attachProp() {
    if (!this.tool.visible || !this.tool.parent) return
    const grip = (hand: T.Object3D, p: T.Vector3) =>
      this.root.worldToLocal(hand.localToWorld(p.set(0, -0.075, 0)))
    const right = grip(this.right, this.center),
      left = grip(this.left, this.palm)
    const angle = Math.atan2(right.z - left.z, left.x - right.x)
    this.tool.position.copy(right).lerp(left, 0.5)
    this.tool.rotation.y = angle
    if (this.pin.visible) {
      this.tool.position.y = 0.998
      this.tool.position.z = Math.max(0.51, this.tool.position.z + 0.055)
      this.tool.scale.x = T.MathUtils.clamp(right.distanceTo(left) / 0.35, 0.8, 1.14)
    } else {
      this.tool.scale.x = 1
      this.tool.position.y += this.pan.visible ? 0.016 : 0.002
      this.tool.position.z += 0.035
    }
  }
  private pendingTime = 0
  private reduced = false
  sync(w: Walker, dt: number, product?: number, gesture?: Gesture, floorY = 0, distanceSq = 0) {
    if (product !== undefined && productsInHand[product])
      this.loaf.geometry = productsInHand[product]
    // The alternate mesh has matching joints and inverse bind matrices.
    // Swap only geometry, preserving mixer time, held props and foot phase.
    const distant = distanceSq > (this.far ? 8 * 8 : 10 * 10)
    if (this.skin && distant !== this.far) {
      const key = this.costume + (distant ? 100 : 0)
      if (distant && !shapes.has(key)) {
        const lod = clone(this.street.scene)
        styleHuman(lod, this.costume)
        fitCostume(lod, this.costume, key)
      }
      const shape = shapes.get(key)
      if (shape) {
        this.skin.geometry = shape
        this.far = distant
      }
    }
    this.root.visible = true
    this.root.position.set(w.x, floorY + 0.004, w.z)
    this.root.rotation.y = w.yaw
    const name = w.motion === 'idle' && gesture ? gesture : w.motion
    this.pose(product === -1 ? 'serve' : name)
    if (product === -1) {
      this.loaf.visible = false
      this.cup.visible = true
    }
    const stride = name === 'walk' ? 1.34 : name === 'run' ? 2.232 : 0
    const clip = this.clips.get(name)
    if (clip && stride)
      clip.timeScale = (w.speed * clip.getClip().duration) / (stride * this.model.scale.z)
    // Keep translation and rotation at the display cadence. Sample distant
    // skeletal animation less often with a separate exit threshold.
    this.reduced = distanceSq > (this.reduced ? 16 * 16 : 19 * 19)
    this.pendingTime += dt
    if (this.reduced && this.pendingTime < 1 / 20) return
    this.mixer.update(this.pendingTime)
    this.pendingTime = 0
    this.attachProp()
  }
}
