import * as T from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { Actor } from './actors'
import { createDistrict } from './district'
import { dressInterior } from './materials'
import { Navigation, type Point, inside } from './nav'
import { Session, Walker } from './session'

export const markers = {
  mix: new T.Vector3(-2.63, 1.23, -0.36),
  bake: new T.Vector3(-1.1, 1.6, -2.65),
  serve: new T.Vector3(1.36, 1.28, 1.88),
  storage: new T.Vector3(3.28, 1.72, -2.93),
  entry: new T.Vector3(3, 2.25, 4.15),
}
type Place = keyof typeof markers | 'crew' | 'orders'
const clamp = T.MathUtils.clamp
export class World {
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(41, 1, 0.075, 93)
  renderer: T.WebGLRenderer
  district = createDistrict()
  nav = new Navigation(this.district.obstacles)
  bakery!: T.Group
  template!: GLTF
  people = new Map<string, Actor>()
  pool = new Map<number, Actor[]>()
  keyLight = new T.DirectionalLight(0xffecd0, 3.15)
  ovenLight = new T.PointLight(0xff8629, 2.5, 3.1)
  ambient = new T.HemisphereLight(0xfff5e8, 0xf9c59c, 1.05)
  focus = new T.Vector3()
  desired = new T.Vector3()
  low = false
  zoom = 1
  yaw = 0.32
  pitch = 0.56
  private angle = 0.32
  private elevation = 0.56
  private range = 11
  private outdoors = false
  private backgroundPeople: Walker[] = []
  private cursor = new T.Mesh(
    new T.RingGeometry(0.24, 0.27, 42),
    new T.MeshBasicMaterial({
      color: 0xffeeb1,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.93,
      depthWrite: false,
    }),
  )
  private hit = new T.Raycaster()
  private plane = new T.Plane(new T.Vector3(0, 1, 0), 0)
  private pointer = new Map<number, T.Vector2>()
  private moved = false
  private clock = 0
  private frame = 0
  private cut = new T.Plane()
  private player = new T.Vector3()
  private line = new T.Vector3()
  onPlace: (site: Place) => void = () => {}
  onWalk: (p: Point) => void = () => {}
  constructor(public canvas: HTMLCanvasElement) {
    const r = (this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    }))
    r.toneMapping = T.ACESFilmicToneMapping
    r.toneMappingExposure = 0.92
    // Slice the streetscape between the orbit camera and the playable area.
    // Keep the bakery and its moving actors on the unclipped materials.
    r.localClippingEnabled = true
    this.district.group.traverse((mesh) => {
      if (mesh instanceof T.Mesh) mesh.material.clippingPlanes = [this.cut]
    })
    r.shadowMap.enabled = true
    r.shadowMap.type = T.PCFShadowMap
    this.scene.background = new T.Color(0xe4eef3)
    this.scene.fog = new T.FogExp2(0xe6e8e0, 0.028)
    const light = this.keyLight
    light.position.set(5, 10, 5.8)
    light.castShadow = true
    Object.assign(light.shadow.camera, { left: -9, right: 9, bottom: -9, top: 9, near: 0.1, far: 38 })
    light.shadow.mapSize.set(1024, 1024)
    light.shadow.bias = -0.00024
    light.shadow.normalBias = 0.027
    light.shadow.radius = 2
    this.ovenLight.position.set(-1.1, 1.13, -2.45)
    this.cursor.rotation.x = -Math.PI / 2
    this.cursor.visible = false
    this.scene.add(
      this.ambient,
      light,
      light.target,
      this.district.group,
      this.ovenLight,
      this.cursor,
    )
    this.resize()
    window.addEventListener('resize', () => this.resize())
    this.bindInput()
  }
  async load() {
    const loader = new GLTFLoader()
    const [shop, people, env] = await Promise.all([
      loader.loadAsync('/bakery.glb'),
      loader.loadAsync('/human.glb'),
      new HDRLoader().loadAsync('/surfaces/venice.hdr'),
    ])
    this.template = people
    this.bakery = shop.scene
    await dressInterior(this.bakery)
    this.bakery.traverse((child) => {
      if (child instanceof T.Mesh) {
        child.receiveShadow = true
        child.castShadow =
          !child.material.transparent &&
          !['floor', 'fixtures', 'glass'].includes(child.parent?.name || child.name)
      }
    })
    env.mapping = T.EquirectangularReflectionMapping
    this.scene.environment = env
    this.scene.environmentIntensity = 0.49
    this.scene.add(this.bakery)
    for (let i = 0; i < 3; i++) {
      const a = new Walker({ x: -13 + i * 12, z: [5.98, 16.3, 6.68][i] })
      this.backgroundPeople.push(a)
    }
  }
  setProfile(low: boolean) {
    this.low = low
    this.renderer.shadowMap.autoUpdate = !low
    this.renderer.shadowMap.needsUpdate = true
    this.resize()
  }
  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        this.low ? 1.1 : 1.8,
        Math.sqrt((this.low ? 690000 : 1750000) / (w * h)),
      ),
    )
    this.renderer.setSize(w, h, false)
  }
  rotate(rad: number) {
    this.yaw += rad
  }
  magnify(factor: number) {
    this.zoom = clamp(this.zoom * factor, 0.62, 2.45)
  }
  home(outdoor = this.outdoors) {
    this.yaw = outdoor ? 0.15 : 0.32
    this.pitch = outdoor ? 0.41 : 0.56
    this.zoom = 1
  }
  private bindInput() {
    const el = this.canvas
    el.oncontextmenu = (e) => e.preventDefault()
    el.addEventListener('pointerdown', (e) => {
      if (this.pointer.size === 0) this.moved = false
      this.pointer.set(e.pointerId, new T.Vector2(e.clientX, e.clientY))
      el.setPointerCapture(e.pointerId)
    })
    el.addEventListener('pointermove', (e) => {
      const pt = this.pointer.get(e.pointerId)
      if (!pt) return
      const dx = e.clientX - pt.x,
        dy = e.clientY - pt.y
      if (!this.moved && Math.hypot(dx, dy) < 4) return
      this.moved = true
      if (this.pointer.size > 1) {
        const other = [...this.pointer.values()].find((v) => v !== pt)!
        this.magnify(
          Math.max(1, Math.hypot(other.x - e.clientX, other.y - e.clientY)) /
            Math.max(1, other.distanceTo(pt)),
        )
      } else {
        this.rotate(-dx * 0.007)
        this.pitch = clamp(this.pitch + dy * 0.005, 0.24, 1.29)
      }
      pt.set(e.clientX, e.clientY)
    })
    el.addEventListener('pointerup', (e) => {
      this.pointer.delete(e.pointerId)
      if (!this.moved && !this.pointer.size) this.pick(e.clientX, e.clientY)
    })
    el.addEventListener('pointercancel', (e) => {
      this.pointer.delete(e.pointerId)
      this.moved = true
    })
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        this.magnify(Math.exp(-e.deltaY * 0.0012))
      },
      { passive: false },
    )
  }
  private pick(x: number, y: number) {
    const { clientWidth: w, clientHeight: h } = this.canvas
    const ray = this.hit
    ray.setFromCamera(new T.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), this.camera)
    for (const [key, a] of this.people) {
      if (!a.root.visible || key === 's0' || key.startsWith('p')) continue
      const d = ray.ray.distanceSqToSegment(
        a.root.position.clone().add(new T.Vector3(0, 0.3, 0)),
        a.root.position.clone().add(new T.Vector3(0, 1.52, 0)),
      )
      if (d < 0.095) return this.onPlace(key[0] === 's' ? 'crew' : 'orders')
    }
    if (!this.outdoors) {
      for (const hit of ray.intersectObject(this.bakery, true)) {
        let obj = hit.object
        while (obj.parent && obj.parent !== this.bakery) obj = obj.parent
        if (!obj.visible) continue
        if (obj.name === 'workbench') return this.onPlace('mix')
        if (obj.name === 'oven') return this.onPlace('bake')
        if (obj.name === 'storage') return this.onPlace('storage')
        if (['shopfront', 'glass'].includes(obj.name)) return this.onPlace('serve')
        if (obj.name === 'floor') break
      }
    }
    const target = ray.ray.intersectPlane(this.plane, new T.Vector3())
    if (!target) return
    if (this.outdoors && inside(target)) return this.onPlace('entry')
    this.onWalk({ x: clamp(target.x, -24, 24), z: clamp(target.z, -24, 24) })
  }
  overlapsFace(p: { x: number; y: number }) {
    for (const [key, actor] of this.people) {
      if (!actor.root.visible || !key.startsWith('s')) continue
      const head = this.project(this.player.copy(actor.root.position).setY(1.6))
      if (head && Math.hypot(p.x - head.x, p.y - head.y) < 36) return true
    }
    return false
  }
  project(point: T.Vector3) {
    const p = point.clone().project(this.camera)
    if (p.z > 1 || p.z < -1) return null
    return {
      x: (p.x + 1) * this.canvas.clientWidth * 0.5,
      y: (1 - p.y) * this.canvas.clientHeight * 0.5,
    }
  }
  private bounds = new T.Sphere(new T.Vector3(), 1.18)
  private viewFrustum = new T.Frustum()
  private viewMatrix = new T.Matrix4()
  private actor(id: string, variant: number, w: Walker, dt: number, product?: number) {
    let a = this.people.get(id)
    this.bounds.center.set(w.x, 0.92, w.z)
    if (!this.viewFrustum.intersectsSphere(this.bounds)) {
      if (a) a.root.visible = false
      return
    }
    if (!a) {
      a = this.pool.get(variant)?.pop() ?? new Actor(this.template, variant)
      a.root.userData.variant = variant
      this.scene.add(a.root)
      this.people.set(id, a)
    }
    a.sync(w, dt, product)
  }
  private cameraFollow(sim: Session, dt: number) {
    if (this.outdoors !== sim.outside) {
      this.outdoors = sim.outside
      this.home()
    }
    const out = this.outdoors,
      ratio = this.camera.aspect
    const w = sim.player
    this.player.set(w.x, 0, w.z)
    const follow = clamp((this.zoom - 1) * 0.95 + (ratio < 0.9 ? 0.39 : 0.17), 0, 1)
    const narrow = ratio < 0.84
    if (out) {
      // Look ahead along the street when orbiting behind the doorway.
      this.desired.set(w.x - Math.sin(this.yaw) * 0.85, 0.95, w.z - Math.cos(this.yaw) * 1.05)
    } else {
      const edge = clamp((Math.max(Math.abs(w.x), Math.abs(w.z)) - 1.4) / 2, 0, 1)
      const track = follow + (1 - follow) * edge
      const shift = (narrow ? 0.9 : 0.39) * (1 - track)
      this.desired.set(
        w.x * track - shift,
        narrow ? 0.65 : 0.86,
        w.z * track + (narrow ? 0.26 : 0.03),
      )
    }
    const smoothing = this.frame ? 1 - Math.exp(-dt * 7) : 1
    this.focus.lerp(this.desired, smoothing)
    this.angle += (this.yaw - this.angle) * smoothing
    this.elevation += (this.pitch - this.elevation) * smoothing
    const radius =
      (out
        ? narrow
          ? 12.6
          : 10.45
        : narrow
          ? clamp(9.35 / Math.sqrt(ratio), 10.75, 15.3)
          : clamp(12.6 / Math.sqrt(ratio), 8.5, 12.85)) / this.zoom
    this.range += (radius - this.range) * smoothing
    const d = this.range * Math.cos(this.elevation)
    const pos = this.camera.position
    pos
      .set(d * Math.sin(this.angle), this.range * Math.sin(this.elevation), d * Math.cos(this.angle))
      .add(this.focus)
    this.camera.lookAt(this.focus)
    this.camera.updateMatrixWorld()
    this.viewMatrix.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse)
    this.viewFrustum.setFromProjectionMatrix(this.viewMatrix)
    this.district.windows.visible = out && !this.low
    const view = this.line.subVectors(this.focus, pos).normalize()
    this.cut.setFromNormalAndCoplanarPoint(view, this.focus)
    this.cut.constant += out ? 5.1 : 5.82
    // Remove the whole canopy rather than leaving a sliced awning over the actor.
    const sameSide =
      (w.z > 4.08 && pos.z > 4.25) ||
      (w.z < -4.08 && pos.z < -4.25) ||
      (w.x > 4.99 && pos.x > 5.1) ||
      (w.x < -4.99 && pos.x < -5.1)
    this.district.facade.visible = out && sameSide
    const pendants = this.bakery.getObjectByName('pendants')
    if (pendants) {
      this.player.y = 1.55
      const head = this.project(this.player)
      pendants.visible =
        !head ||
        ![-3.28, -1.89].some((x) => {
          const lamp = this.project(new T.Vector3(x, 2.67, -0.44))
          return (
            lamp &&
            Math.hypot(head.x - lamp.x, head.y - lamp.y) <
              (this.canvas.clientHeight * 0.72) / this.range
          )
        })
    }
    const west = this.bakery.getObjectByName('left'),
      north = this.bakery.getObjectByName('back')
    if (west) west.visible = out || pos.x > -4.65
    if (north) north.visible = out || pos.z > -3.8
    const oven = this.bakery.getObjectByName('oven')
    if (oven) oven.visible = out || pos.z > -2.8 || Math.abs(w.x + 1) > 2.2
    const rack = this.bakery.getObjectByName('storage')
    if (rack) rack.visible = out || pos.z > -2.8 || w.x < 1.35
    const anchor = out ? this.focus : new T.Vector3()
    this.keyLight.target.position.copy(anchor)
    this.keyLight.position.set(6, 10, 5.2).add(anchor)
  }
  draw(sim: Session, dt: number, gameDt: number) {
    this.clock += gameDt
    this.cameraFollow(sim, dt)
    this.ovenLight.intensity = 2.5 + Math.sin(this.clock * 4) * 0.25
    const active = new Set<string>()
    sim.staff.forEach((w, i) => {
      if (sim.g.workers[i].hired) {
        active.add('s' + i)
        this.actor('s' + i, i, w, gameDt, sim.g.tasks[i]?.product)
      }
    })
    sim.guests.forEach((q) => {
      const id = 'c' + q.id
      active.add(id)
      this.actor(id, 3 + ((q.id - 1) % 6), q.body, gameDt)
    })
    if (this.outdoors) {
      this.backgroundPeople.forEach((w, i) => {
        if (!w.walking)
          w.path = this.nav.path(w, { x: w.x > 0 ? -18 : 18, z: w.z }, [
            sim.player,
            ...sim.guests.map((q) => q.body),
          ])
        // Use the same motion step when rendering a long frame on a slow device.
        for (let remaining = Math.min(gameDt, 2); remaining > 0; remaining -= 0.05)
          w.move(Math.min(0.05, remaining))
        active.add('p' + i)
        this.actor('p' + i, 6 + i, w, gameDt)
      })
    }
    for (const [id, actor] of this.people) {
      if (!active.has(id)) {
        this.people.delete(id)
        actor.root.removeFromParent()
        const v = actor.root.userData.variant
        if (!this.pool.has(v)) this.pool.set(v, [])
        this.pool.get(v)!.push(actor)
      }
    }
    const dest = sim.player.path.at(-1)
    this.cursor.visible = !!dest
    if (dest) this.cursor.position.set(dest.x, 0.038, dest.z)
    if (this.low && (this.frame % 4 === 0 || dt > 0.11)) this.renderer.shadowMap.needsUpdate = true
    this.renderer.render(this.scene, this.camera)
    this.frame++
  }
}
