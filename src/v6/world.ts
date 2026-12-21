import {RoadTest} from './car'
import * as T from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { Actor } from './actors'
import { createDistrict } from './district'
import { dressInterior } from './materials'
import { Navigation, type Point, inside, waitToCross, distance } from './nav'
import { Session, Walker } from './session'

import { Daylight, createFurnishings, finishes } from './living'
import { createShops, roomAt, shopPeople, centre, destinations } from './shops'
import { onDuty } from './business'
import { roadHeight } from './traffic'

export const markers = {
  mix: new T.Vector3(-2.63, 1.23, -0.36),
  bake: new T.Vector3(-1.1, 1.6, -2.65),
  serve: new T.Vector3(1.36, 1.28, 1.88),
  storage: new T.Vector3(3.28, 1.72, -2.93),
  entry: new T.Vector3(3, 2.25, 4.15),
  cafe: new T.Vector3(11.55, 2.22, 3.6),
  showroom: new T.Vector3(-11.55, 2.22, 3.6),
  coffee: new T.Vector3(12.68, 1.4, -1.83),
  decor: new T.Vector3(-12.7, 1.35, -1.45),
}
type Place = keyof typeof markers | 'flora' | 'florist' | 'depot' | 'logistics' | 'crew' | 'orders'
const clamp = T.MathUtils.clamp
export class World {
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(40, 1, 0.26, 78)
  renderer: T.WebGLRenderer
  district = createDistrict()
  shops = createShops()
  vehicle=new RoadTest(this.district.obstacles)
  orbitRate=0
  furniture = createFurnishings()
  nav = new Navigation([...this.district.obstacles, ...this.shops.obstacles])
  private cycle!: Daylight
  private interior!: Awaited<ReturnType<typeof dressInterior>>
  room: ReturnType<typeof roomAt> = null
  finish = 0
  portrait = 0
  cinematic = false
  offset = new T.Vector3()
  private visitors = [
    {
      w: new Walker({ x: 31, z: 6.25 }),
      steps: [
        { x: 35.2, z: 0.18 },
        { x: 43, z: 5.21 },
        { x: 29, z: 6.6 },
      ],
      index: 0,
      wait: 0,
    },
    {
      w: new Walker({ x: 54.6, z: 6.65 }),
      steps: [
        { x: 50.75, z: 0.08 },
        { x: 47, z: 5 },
        { x: 53.4, z: 6.5 },
      ],
      index: 0,
      wait: 0,
    },
  ]
  private seller = new Walker({ x: 36.4, z: -2.75 })
  private porter = new Walker({ x: 51.95, z: -2.77 })
  moveCamera(x: number, z: number) {
    const a = this.angle
    this.offset.x += x * Math.cos(a) + z * Math.sin(a)
    this.offset.z += z * Math.cos(a) - x * Math.sin(a)
    this.offset.x = clamp(this.offset.x, -26, 26)
    this.offset.z = clamp(this.offset.z, -18, 18)
  }
  private routeShop(spot: keyof typeof centre) {
    const inside = { flora: 'flora', depot: 'logistics', cafe: 'coffee', showroom: 'decor' } as const
    this.onPlace(this.room === spot ? inside[spot] : spot === 'flora' ? 'florist' : spot)
  }
  night = 0
  private barista = new Walker(shopPeople.barista)
  private coffeeGuests = [new Walker(shopPeople.guest), new Walker(shopPeople.waiting)]
  private shopper = new Walker(shopPeople.shopper)
  private cafeSold = 0
  private serving = 0
  private pouringUntil = -1
  pour(time: number) {
    this.pouringUntil = time + 1.1
  }
  private pair = [new Walker({ x: -2.75, z: 5.85 }), new Walker({ x: -3.84, z: 6.08 })]
  get talkers() {
    return this.pair
  }
  get onStreet() {
    return this.outdoors && !this.room
  }
  bakery!: T.Group
  template!: GLTF
  private streetTemplate!: GLTF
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
  get heading() {
    return this.angle
  }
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

  private player = new T.Vector3()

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
    r.toneMappingExposure = 1.01
    r.shadowMap.enabled = true
    r.shadowMap.type = T.PCFShadowMap
    this.scene.background = new T.Color(0xe4eef3)
    this.scene.fog = new T.FogExp2(0xe6e8e0, 0.028)
    const light = this.keyLight
    light.position.set(5, 10, 5.8)
    light.castShadow = true
    Object.assign(light.shadow.camera, {
      left: -12,
      right: 12,
      bottom: -12,
      top: 12,
      near: 3,
      far: 49,
    })
    light.shadow.camera.updateProjectionMatrix()
    light.shadow.mapSize.set(1536, 1536)
    light.shadow.bias = -0.00024
    light.shadow.normalBias = 0.021
    light.shadow.radius = 1.45
    this.ovenLight.position.set(-1.1, 1.13, -2.45)
    this.cursor.rotation.x = -Math.PI / 2
    this.cursor.visible = false
    this.scene.add(
      this.ambient,
      light,
      light.target,
      this.district.group,
      this.shops.group,
      this.furniture.group,
      this.ovenLight,
      this.cursor,
    )
    this.cycle = new Daylight(this.scene, light, this.ambient)
    this.resize()
    window.addEventListener('resize', () => this.resize())
    this.bindInput()
  }
  async load() {
    const loader = new GLTFLoader()
    const [shop, people, street, env] = await Promise.all([
      loader.loadAsync('/bakery.glb'),
      loader.loadAsync('/human.glb'),
      loader.loadAsync('/street.glb'),
      new HDRLoader().loadAsync('/surfaces/venice.hdr'),
    ])
    this.template = people
    this.streetTemplate = street
    this.bakery = shop.scene
    this.interior = await dressInterior(this.bakery)
    const maximum = Math.min(8, this.renderer.capabilities.getMaxAnisotropy())
    for (const root of [this.bakery, this.district.group, this.shops.group]) {
      root.traverse((m) => {
        if (!(m instanceof T.Mesh)) return
        for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
          for (const tex of [mat.map, mat.normalMap, mat.bumpMap, mat.roughnessMap]) {
            if (tex?.isTexture && !tex.isDataTexture && !tex.isCompressedTexture) {
              tex.anisotropy = maximum
              tex.minFilter = T.LinearMipmapLinearFilter
              tex.generateMipmaps = true
            }
          }
          if (mat.alphaTest > 0) mat.alphaToCoverage = true
        }
      })
    }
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
    for (const [x, z] of [
      [-13, 6.18],
      [-4, 16.95],
      [9, 6.69],
      [3.64, 7.42],
      [19, 16.8],
      [-15, 7.5],
      [14.4, 16.96],
    ]) {
      const a = new Walker({ x, z })
      a.speed = 1.56 + this.backgroundPeople.length * 0.04
      this.backgroundPeople.push(a)
    }
    this.pair[0].yaw = this.pair[0].facing = -1.4
    this.pair[1].yaw = this.pair[1].facing = 1.74
    for (const guest of this.coffeeGuests) guest.yaw = guest.facing = Math.PI
    this.shopper.facing = -1.8
  }
  setProfile(low: boolean) {
    if (low !== this.low) {
      const shadow = this.keyLight.shadow
      shadow.map?.depthTexture?.dispose()
      shadow.map?.dispose()
      shadow.map = null
      const side = low ? 1024 : 1536
      shadow.mapSize.set(side, side)
    }
    this.low = low
    // Keep dynamic shadows in phase with the actors even on the Eco profile.
    this.renderer.shadowMap.autoUpdate = true
    this.renderer.shadowMap.needsUpdate = true
    this.resize()
  }
  scale = 1
  setBudget(low: boolean, scale: number) {
    this.scale = scale
    this.setProfile(low)
  }
  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(
      this.scale *
        Math.min(
          devicePixelRatio,
          this.low ? 1.25 : 2,
          Math.sqrt((this.low ? 810000 : 2050000) / (w * h)),
        ),
    )
    this.renderer.setSize(w, h, false)
  }
  rotate(rad: number) {
    this.yaw += rad
  }
  magnify(factor: number) {
    this.zoom = clamp(this.zoom * factor, 0.72, 2.85)
  }
  home(outdoor = this.onStreet) {
    const az = outdoor ? 0.12 : this.room ? -0.24 : 0.3
    this.yaw = this.angle + Math.atan2(Math.sin(az - this.angle), Math.cos(az - this.angle))
    this.pitch = outdoor ? 0.405 : 0.535
    this.zoom = 1
  }
  private bindInput() {
    const el = this.canvas
    el.oncontextmenu = (e) => e.preventDefault()
    el.addEventListener('pointerdown', (e) => {
      this.moved = this.pointer.size !== 0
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
        if (this.cinematic && e.shiftKey) {
          this.moveCamera(-dx * 0.02, -dy * 0.02)
          pt.set(e.clientX, e.clientY)
          return
        }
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
    if (this.cinematic||this.vehicle.active) return
    if (this.outdoors) {
      for (const h of ray.intersectObject(this.shops.group, true)) {
        let hidden = false
        for (let node: T.Object3D | null = h.object; node; node = node.parent)
          if (!node.visible) hidden = true
        const spot = h.object.userData.place
        if (!hidden && spot) return this.routeShop(spot)
      }
    }
    if (
      !this.outdoors &&
      ray.intersectObjects(this.furniture.group.children.filter((m) => m.visible)).length
    )
      return this.onPlace('decor')
    for (const [key, a] of this.people) {
      if (!a.root.visible || key === 's0' || key.startsWith('p')) continue
      const d = ray.ray.distanceSqToSegment(
        a.root.position.clone().add(new T.Vector3(0, 0.3, 0)),
        a.root.position.clone().add(new T.Vector3(0, 1.52, 0)),
      )
      if (d < 0.095 && (key === 'flora' || key === 'depot')) return this.routeShop(key)
      if (d < 0.095)
        return this.onPlace(
          key[0] === 'b' ? 'coffee' : key === 'v' ? 'decor' : key[0] === 's' ? 'crew' : 'orders',
        )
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
    const room = roomAt(target)
    if (room && !this.room) return this.routeShop(room)
    if (this.outdoors && inside(target)) return this.onPlace('entry')
    this.onWalk({ x: clamp(target.x, -24, 60), z: clamp(target.z, -24, 24) })
  }
  overlapsFace(p: { x: number; y: number }) {
    for (const [key, actor] of this.people) {
      if (!actor.root.visible || key.startsWith('p')) continue
      const head = this.project(this.player.copy(actor.root.position).setY(1.6))
      if (head && Math.hypot(p.x - head.x, p.y - head.y) < 40) return true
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
  private bounds = new T.Sphere(new T.Vector3(), 1.83)
  private viewFrustum = new T.Frustum()
  private viewMatrix = new T.Matrix4()
  private actor(
    id: string,
    variant: number,
    w: Walker,
    dt: number,
    product?: number,
    gesture?: 'talk' | 'look' | 'cheer',
  ) {
    let a = this.people.get(id)
    this.bounds.center.set(w.x - 0.42, 0.92, w.z - 0.4)
    if (!this.viewFrustum.intersectsSphere(this.bounds)) {
      if (a) a.root.visible = false
      return
    }
    if (id === 's0' && a && a.root.userData.variant !== variant) {
      a.root.removeFromParent()
      this.pool.set(a.root.userData.variant, [a])
      a = undefined
    }
    if (!a) {
      a = this.pool.get(variant)?.pop() ?? new Actor(this.template, variant, this.streetTemplate)
      a.root.userData.variant = variant
      this.scene.add(a.root)
      this.people.set(id, a)
    }
    a.sync(
      w,
      Math.min(dt, 0.2),
      product,
      gesture,
      roadHeight(w),
      this.camera.position.distanceToSquared(this.bounds.center),
    )
  }
  private bakeryVolume = new T.Box3(new T.Vector3(-5.17, 0, -4.08), new T.Vector3(5.17, 3.9, 4.38))
  private bakeryShadow = new T.Box3(new T.Vector3(-8.6, -0.6, -7.45), new T.Vector3(5.85, 5, 5))
  private pack = new T.Group()
  private parcels = [0, 1, 2].map((i) => {
    const box = new T.Mesh(
      new T.BoxGeometry(0.37, 0.158, 0.24),
      new T.MeshStandardMaterial({ color: 0xba8045, roughness: 0.88 }),
    )
    box.position.set(0, 1 + i * 0.163, -0.245)
    const wrap = new T.Mesh(
      new T.BoxGeometry(0.065, 0.161, 0.244),
      new T.MeshStandardMaterial({ color: 0xf0d3a5 }),
    )
    box.add(wrap)
    this.pack.add(box)
    return box
  })
  private cameraFollow(sim: Session, dt: number) {
    const room = this.vehicle.active?null:roomAt(sim.player)
    if (this.outdoors !== (this.vehicle.active||sim.outside) || this.room !== room) {
      this.room = room
      this.outdoors = this.vehicle.active||sim.outside
      if(!this.vehicle.active)this.home(this.onStreet)
    }
    const out = this.outdoors,
      ratio = this.camera.aspect
    const w=this.vehicle.active?this.vehicle:sim.player
    if(this.cinematic)this.yaw+=dt*this.orbitRate
    this.player.set(w.x, 0, w.z)
    const follow = clamp((this.zoom - 1) * 0.95 + (ratio < 0.9 ? 0.39 : 0.17), 0, 1)
    const narrow = ratio < 0.84
    if(this.vehicle.active){
      const lead=this.vehicle.speed*.23
      this.desired.set(w.x+Math.cos(this.vehicle.yaw)*lead,.58,w.z+Math.sin(this.vehicle.yaw)*lead)
    }else if (this.room) {
      const center = centre[this.room]
      this.desired.set(center + (w.x - center) * follow, 0.78, -0.75 + (w.z + 0.75) * follow)
    } else if (out) {
      // Look ahead along the street when orbiting behind the doorway.
      this.desired.set(w.x - Math.sin(this.yaw) * 0.85, 1.18, w.z - Math.cos(this.yaw) * 1.05)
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
    if (this.cinematic) this.desired.add(this.offset)
    this.focus.lerp(this.desired, smoothing)
    this.angle += (this.yaw - this.angle) * smoothing
    this.elevation += (this.pitch - this.elevation) * smoothing
    const radius =
      (this.room
        ? narrow
          ? 13.7
          : 10.25
        : out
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
    this.district.faceStreet(this.cinematic ? this.focus : w, pos)
    const obstruction = this.bakeryVolume
    const blocked =
      obstruction.intersectsSphere(new T.Sphere(pos, 0.12)) ||
      new T.Line3(pos, this.player).distance() < 0.01
    const sight = new T.Ray(pos, this.focus.clone().sub(pos).normalize())
    const hit = sight.intersectBox(obstruction, new T.Vector3())
    this.district.facade.visible = out && !blocked && (!hit || hit.distanceTo(pos) >= this.range)
    this.bakery.visible = this.viewFrustum.intersectsBox(this.bakeryShadow)
    this.furniture.group.visible = this.bakery.visible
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
    if (west) west.visible = this.district.facade.visible || pos.x > -4.65
    if (north) north.visible = this.district.facade.visible || pos.z > -3.8
    const oven = this.bakery.getObjectByName('oven')
    if (oven) oven.visible = out || pos.z > -2.8 || Math.abs(w.x + 1) > 2.2
    const rack = this.bakery.getObjectByName('storage')
    if (rack) rack.visible = out || pos.z > -2.8 || w.x < 1.35
  }
  draw(sim: Session, dt: number, gameDt: number) {
    this.clock += gameDt
    this.cameraFollow(sim, dt)
    const g = sim.g
    const night = (this.night = this.cycle.update(g.time, this.focus, this.outdoors))
    this.interior.update(night, finishes[this.finish]?.color)
    this.furniture.update(g)
    this.shops.update(night, this.room, this.camera.position, g.reno, sim.player)
    this.ovenLight.intensity =
      (g.tasks.some((t) => t?.action === 'bake') ? 4 : 1.4) + Math.sin(this.clock * 4) * 0.12
    const active = new Set<string>()
    sim.staff.forEach((w, i) => {
      if ((!i&&!this.vehicle.active) || (i>0&&this.bakery.visible && onDuty(sim.g, i))) {
        active.add('s' + i)
        this.actor(
          's' + i,
          i || this.portrait,
          w,
          gameDt,
          !i && this.room === 'cafe' && g.time < this.pouringUntil ? -1 : sim.g.tasks[i]?.product,
          i > 0 && g.time % 12 < 2 ? 'look' : undefined,
        )
      }
    })
    const carrier = this.people.get('s0')
    if (carrier && this.pack.parent !== carrier.root) carrier.root.add(this.pack)
    this.pack.visible = !!g.plus.bag.length
    if (this.pack.visible)
      this.parcels.forEach((box, i) => {
        box.visible = g.plus.bag.length > i
        if (box.visible) box.material.color.setHex([0xbf8144, 0x526f70, 0x984858][g.plus.bag[i]])
      })
    if (this.bakery.visible || this.outdoors)
      sim.guests.forEach((q) => {
        const id = 'c' + q.id
        active.add(id)
        this.actor(
          id,
          3 + ((q.id - 1) % 6),
          q.body,
          gameDt,
          undefined,
          g.tasks.some((t) => t?.customer === q.id)
            ? 'cheer'
            : (q.id + g.time) % 8 < 2
              ? 'look'
              : undefined,
        )
      })
    {
      if (g.plus.flora.staff) {
        active.add('flora')
        this.actor('flora', 1, this.seller, gameDt, undefined, g.time % 5 < 2 ? 'talk' : 'look')
      }
      active.add('depot')
      this.actor('depot', 7, this.porter, gameDt, undefined, 'look')
      this.visitors.forEach((v, i) => {
        const w = v.w
        if (v.wait > 0) {
          v.wait -= gameDt
          w.motion = 'idle'
        } else if (!w.walking) {
          w.path = this.nav.path(w, v.steps[v.index], [sim.player])
          v.index = (v.index + 1) % v.steps.length
        } else if (distance(w, sim.player) > 0.56 || sim.player.walking) {
          w.move(Math.min(gameDt, 0.18))
          if (!w.walking) v.wait = 5
        }
        const id = 'pShop' + i
        active.add(id)
        this.actor(id, 4 + i, w, gameDt, undefined, v.wait > 0 ? 'talk' : 'look')
      })

      const bystanders = [sim.player, ...sim.guests.map((q) => q.body), ...this.pair]
      for (let i = 0; i < this.backgroundPeople.length; i++) {
        const w = this.backgroundPeople[i]
        if(this.vehicle.active&&w.z>7.8&&w.z<16.7)continue
        if (!w.walking) {
          const dst =
            i >= 3 && i <= 5
              ? { x: [3.64, 19, -15][i - 3], z: w.z < 11 ? 16.95 : 6.15 }
              : { x: w.x > 0 ? -18 : 18, z: w.z }
          w.path = this.nav.path(w, dst, bystanders)
        }
        for (let left = Math.min(gameDt, 1.5); left > 0; left -= 0.05) {
          if (waitToCross(w, w.path[0], g.time - left)) {
            w.motion = 'idle'
            break
          }
          if (distance(w, sim.player) < 0.55 && !sim.player.walking) {
            w.path = []
            w.motion = 'idle'
            break
          }
          w.move(Math.min(0.05, left))
        }
        active.add('p' + i)
        this.actor('p' + i, 3 + ((i + 2) % 6), w, gameDt, undefined, 'look')
      }

      this.pair.forEach((w, i) => {
        const id = 'pt' + i
        if (distance(w, sim.player) < 0.49) return
        active.add(id)
        this.actor(
          id,
          5 + 2 * i,
          w,
          gameDt,
          undefined,
          Math.floor(g.time / 3) % 2 === i ? 'talk' : 'look',
        )
      })
      if (g.cafe.status !== 'closed') {
        if (g.cafe.sold !== this.cafeSold) {
          if (g.time >= this.pouringUntil) this.serving = g.time + 1.25
          this.cafeSold = g.cafe.sold
        }
        if (g.cafe.barista) {
          this.barista.motion = g.time < this.serving ? 'serve' : 'idle'
          active.add('b')
          this.actor('b', 9, this.barista, gameDt, undefined, 'talk')
        }
        this.coffeeGuests.forEach((w, i) => {
          if (i >= g.cafe.queue || distance(sim.player, w) < 0.47) return
          active.add('b' + i)
          this.actor('b' + i, 7 - i, w, gameDt, undefined, g.time % 8 < 2 ? 'talk' : 'look')
        })
      }
      if (distance(sim.player, this.shopper) > 0.45) {
        this.shopper.move(Math.min(0.2, gameDt))
        active.add('v')
        this.actor('v', 6, this.shopper, gameDt, undefined, g.time % 8 < 4 ? 'talk' : 'look')
      }
    }
    this.district.update(
      g.time,
      night,
      [sim.player, ...this.backgroundPeople, ...sim.guests.map((q) => q.body)],
      this.viewFrustum,this.vehicle,
    )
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

    this.renderer.render(this.scene, this.camera)
    this.frame++
  }
}
