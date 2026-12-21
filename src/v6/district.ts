import {bays,type RoadTest} from './car'
import { detailBand } from './quality'
import * as T from 'three'
import { motorPool } from './trafficModels'
import { crossings, junction, lightState, walkSignal, parking, type RoadUser } from './traffic.ts'

type Block = { x: number; z: number; w: number; d: number }
type Item = { module: number; matrix: T.Matrix4; color: T.Color }
const PI = Math.PI
const green = 0x153f39,
  dark = 0x17272c,
  brass = 0xc69249,
  ivory = 0xf3e6cb,
  walnut = 0x874e31

// X / Z are metres. Each shop is assembled in its own local frame, then
// instanced by surface and primitive. This keeps signage, roof and shopfront
// removable in one operation when the camera moves through the entrance.
export function createDistrict() {
  const group = new T.Group(),
    facade = new T.Group()
  group.name = 'Cartier · Strada Teilor'
  facade.name = 'MIEZ · fațadă'
  group.add(facade)
  const obstacles: Block[] = []
  let seed = 129064
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const jitter = (range: number) => (rand() - 0.5) * 2 * range
  function paint(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d')!)
    const t = new T.CanvasTexture(c)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 8
    t.generateMipmaps = true
    t.minFilter = T.LinearMipmapLinearFilter
    return t
  }
  // One shared, repeatable scan. Geometry UVs are in metres in every slab,
  // avoiding a seam at the T junction or a texture stretch on narrow sections.
  const loader = new T.TextureLoader()
  const scan = (id: string) => {
    const t = loader.load('/city/' + id + '.webp')
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = 8
    t.minFilter = T.LinearMipmapLinearFilter
    return t
  }
  const ground = scan('diff'),
    normal = scan('nor_gl'),
    arm = scan('arm')
  ground.colorSpace = T.SRGBColorSpace
  const groundMat = new T.MeshStandardMaterial({
    map: ground,
    normalMap: normal,
    normalScale: new T.Vector2(0.78, 0.78),
    aoMap: arm,
    roughnessMap: arm,
    roughness: 0.96,
  })
  // Keep a light local limestone hue, with the relief taken from the stone scan.
  groundMat.color.setRGB(1.67, 1.7, 1.76)
  const asphaltMap = paint(512, 512, (c) => {
    const image = c.createImageData(512, 512)
    for (let i = 0; i < image.data.length; i += 4) {
      const v = 80 + jitter(28)
      image.data[i] = v - 3
      image.data[i + 1] = v
      image.data[i + 2] = v + 4
      image.data[i + 3] = 255
    }
    c.putImageData(image, 0, 0)
  })
  // Layered sprays of heart-shaped linden leaves with veins. They grow
  // from a branch, unlike a flat opaque sphere or an always-facing billboard.
  const canopyMap = paint(256, 256, (c) => {
    for (let k = 0; k < 9; k++) {
      c.save()
      c.translate(128, 136)
      c.rotate(k * 2.4)
      const length = 64 + rand() * 36
      c.strokeStyle = '#817049'
      c.lineWidth = 2.6
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(-8, -24, 9, -length * 0.72, 1, -length)
      c.stroke()
      for (let i = 0; i < 10; i++) {
        c.save()
        c.translate(i % 2 ? 3 : -3, (-(i + 2) * length) / 11)
        c.rotate((i % 2 ? 1 : -1) * (0.53 + rand() * 0.78))
        const len = 17 + rand() * 13,
          w = len * (0.48 + rand() * 0.2)
        const fill = c.createLinearGradient(-w, 0, w, 0)
        const pale = rand() > 0.5
        fill.addColorStop(0, pale ? '#f6f9b4' : '#cadf98')
        fill.addColorStop(0.52, pale ? '#daed98' : '#d4dd87')
        fill.addColorStop(0.55, pale ? '#b2c678' : '#a4b16e')
        fill.addColorStop(1, pale ? '#f3e8b5' : '#babd7d')
        c.fillStyle = fill
        c.beginPath()
        c.moveTo(0, 0)
        c.bezierCurveTo(-w, 5, -w, -len * 0.5, 1, -len)
        c.bezierCurveTo(w, -len * 0.48, w, 5, 0, 0)
        c.fill()
        c.restore()
      }
      c.restore()
    }
  })
  const bark = paint(128, 256, (c) => {
    c.fillStyle = '#826348'
    c.fillRect(0, 0, 128, 256)
    for (let j = 0; j < 440; j++) {
      const x = rand() * 128,
        y = rand() * 256
      c.strokeStyle = j % 3 ? '#301f1855' : '#d2bc8f88'
      c.lineWidth = rand() * 2
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + jitter(3), y + rand() * 70)
      c.stroke()
    }
  })
  const barkMat = new T.MeshStandardMaterial({
    map: bark,
    bumpMap: bark,
    bumpScale: 0.019,
    roughness: 0.91,
  })
  const splash = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#ffde9ee0')
    g.addColorStop(0.55, '#ffbb6750')
    g.addColorStop(1, '#ffbb6700')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const nightLight = new T.MeshBasicMaterial({
    map: splash,
    transparent: true,
    blending: T.AdditiveBlending,
    opacity: 0,
    depthWrite: false,
  })
  const occlusionMap = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 8, 64, 64, 64)
    g.addColorStop(0, '#332211')
    g.addColorStop(0.57, '#36251870')
    g.addColorStop(1, '#39251f00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const masonryMap = paint(256, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, '#b7ac9c')
    g.addColorStop(0.033, '#f9f5ef')
    g.addColorStop(0.69, '#eeeeed')
    g.addColorStop(1, '#a4988c')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 512)
    const image = c.getImageData(0, 0, 256, 512)
    for (let i = 0; i < image.data.length; i += 4) {
      const dust = jitter(11)
      for (let j = 0; j < 3; j++) image.data[i + j] += dust
    }
    c.putImageData(image, 0, 0)
    for (let i = 0; i < 36; i++) {
      c.fillStyle = '#49290820'
      c.fillRect(0, i * 14.25, 256, 1)
      c.fillStyle = '#ffffff60'
      c.fillRect(0, i * 14.25 + 1, 256, 0.7)
    }
  })
  const reflectionMap = paint(256, 256, (c) => {
    const gradient = c.createLinearGradient(0, 0, 40, 256)
    gradient.addColorStop(0, '#8ea1ac')
    gradient.addColorStop(0.18, '#c8d8d8')
    gradient.addColorStop(0.4, '#8ca3af')
    gradient.addColorStop(0.74, '#3b5264')
    gradient.addColorStop(1, '#6f7272')
    c.fillStyle = gradient
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 6; i++) {
      const y = 139 + jitter(32),
        x = i * 42
      c.fillStyle = '#1325329a'
      c.fillRect(x, y, 45, 109)
      c.fillRect(x + 9, y - 5, 7, 9)
      for (let j = 0; j < 4; j++) {
        c.fillStyle = j % 2 ? '#ffffee30' : '#16191d40'
        c.fillRect(x + 4, y + 6 + j * 18, 11, 13)
        c.fillRect(x + 23, y + 6 + j * 18, 11, 13)
      }
    }
    for (const x of [0, 190]) {
      c.fillStyle = '#ffdda220'
      c.fillRect(x, 0, 66, 256)
      for (let i = 0; i < 5; i++) {
        c.fillStyle = '#fff3b525'
        c.fillRect(x + i * 12, 0, 4, 256)
      }
    }
  })
  const plasterMat = new T.MeshStandardMaterial({
    map: masonryMap,
    bumpMap: masonryMap,
    bumpScale: 0.015,
    roughness: 0.93,
  })
  const windowsMat = new T.MeshStandardMaterial({
    map: reflectionMap,
    roughness: 0.26,
    metalness: 0.26,
  })
  const stone = new T.MeshStandardMaterial({ roughness: 0.88 })
  const metal = new T.MeshStandardMaterial({ roughness: 0.36, metalness: 0.58 })
  const enamel = new T.MeshStandardMaterial({ roughness: 0.24, metalness: 0.32 })
  const glass = new T.MeshStandardMaterial({
    transparent: true,
    opacity: 0.22,
    metalness: 0.22,
    roughness: 0.13,
    depthWrite: false,
  })
  const leaves = new T.MeshStandardMaterial({
    map: canopyMap,
    alphaTest: 0.39,
    alphaToCoverage: true,
    side: T.DoubleSide,
    roughness: 0.99,
  })
  const ao = new T.MeshBasicMaterial({
    map: occlusionMap,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  })
  const light = new T.MeshStandardMaterial({ emissive: 0xffd292, emissiveIntensity: 0.68 })
  const cube = new T.BoxGeometry(),
    axis = new T.CylinderGeometry(0.5, 0.5, 1, 10)
  const cone = new T.CylinderGeometry(0.34, 0.5, 1, 9)
  const ball = new T.SphereGeometry(0.5, 7, 5)
  const bush = new T.SphereGeometry(0.5, 6, 4)
  const twig = new T.CylinderGeometry(0.21, 0.5, 1, 6, 1, true)
  const blossom = new T.SphereGeometry(0.5, 5, 4)
  const apartment = new T.MeshStandardMaterial({
    map: reflectionMap,
    emissiveMap: reflectionMap,
    emissive: 0xffad60,
    emissiveIntensity: 0,
    metalness: 0.17,
    roughness: 0.36,
  })
  const lampColors = [0xff301b, 0xffbd36, 0x47ec91]
  const glassSignal = lampColors.map((c) => new T.MeshBasicMaterial({ color: c, toneMapped: false }))
  const walkers = [0xfb3824, 0x4fffd4].map(
    (c) => new T.MeshBasicMaterial({ color: c, toneMapped: false }),
  )
  const sheet = new T.PlaneGeometry()
  const floor = new T.PlaneGeometry().rotateX(-PI / 2)
  const layers = new Map<T.Group, Map<T.BufferGeometry, Map<T.Material, Item[]>>>()
  let moduleId = -1
  let root = group
  const origin = new T.Matrix4(),
    dummy = new T.Object3D()
  function front(x = 0, z = 0, rot = 0) {
    origin.makeRotationY(rot).setPosition(x, 0, z)
  }
  function add(
    g: T.BufferGeometry,
    m: T.Material,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    dummy.rotation.set(rx, ry, rz)
    dummy.updateMatrix()
    if (!layers.has(root)) layers.set(root, new Map())
    const layer = layers.get(root)!
    if (!layer.has(g)) layer.set(g, new Map())
    const geom = layer.get(g)!
    if (!geom.has(m)) geom.set(m, [])
    geom
      .get(m)!
      .push({
        module: moduleId,
        matrix: dummy.matrix.clone().premultiply(origin),
        color: new T.Color(color),
      })
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    m: T.Material = stone,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    add(cube, m, color, x, y, z, w, h, d, rx, ry, rz)
  }
  function cylinder(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    color: number,
    m: T.Material = metal,
  ) {
    add(axis, m, color, x, y, z, r * 2, h, r * 2)
  }
  function blob(x: number, z: number, w: number, d: number, y = 0.006) {
    add(floor, ao, 0xffffff, x, y, z, w, 1, d)
  }
  function block(x: number, z: number, w: number, d: number) {
    const p = new T.Vector3(x, 0, z).applyMatrix4(origin)
    obstacles.push({ x: p.x, z: p.z, w, d })
  }
  const signs = paint(2048, 1024, () => {})
  const labelCtx = (signs.image as HTMLCanvasElement).getContext('2d')!
  const signMat = new T.MeshStandardMaterial({
    map: signs,
    transparent: true,
    alphaTest: 0.18,
    roughness: 0.42,
    metalness: 0.22,
  })
  const labelGeo = new Map<string, T.PlaneGeometry>()
  function sign(
    label: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    ink = '#fff5d9',
    serif = false,
  ) {
    if (!labelGeo.has(label)) {
      const i = labelGeo.size
      const a = i % 4,
        b = Math.floor(i / 4)
      const c = labelCtx
      c.save()
      c.translate(a * 512 + 256, b * 128 + 64)
      c.fillStyle = ink
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      c.font = serif ? 'bold 89px Georgia, serif' : 'bold 81px Arial, sans-serif'
      if (label === 'MIEZ') c.font = 'bold 113px Georgia, serif'
      c.fillText(label, 0, 69 - 64, 498)
      c.restore()
      const g = new T.PlaneGeometry()
      const uv = g.getAttribute('uv')
      for (let j = 0; j < uv.count; j++)
        uv.setXY(j, (a + 0.006 + uv.getX(j) * 0.988) / 4, (7 - b + 0.004 + uv.getY(j) * 0.992) / 8)
      labelGeo.set(label, g)
    }
    add(labelGeo.get(label)!, signMat, 0xffffff, x, y, z, w, h, 1)
  }
  function awning(x: number, y: number, w: number, d: number, color: number, striped = true) {
    const drop = 0.28 * d,
      n = Math.max(5, Math.round(w / 0.245) | 1)
    for (let i = 0; i < n; i++) {
      const dx = x + ((i + 0.5 - n / 2) * w) / n,
        tint = striped && i % 2 === 1 ? ivory : color
      box(
        dx,
        y - drop * 0.5,
        d * 0.5 + 0.05,
        w / n,
        0.033,
        Math.hypot(d, drop),
        tint,
        stone,
        Math.atan2(drop, d),
      )
      box(dx, y - drop - 0.074, d + 0.047, w / n, 0.155, 0.035, tint)
      if (i === 0 || i === n - 1)
        box(dx, y - drop - 0.17, d * 0.48, 0.028, 0.035, 1.09 * d, brass, metal, -0.35)
    }
    box(x, y - drop - 0.149, d + 0.069, w, 0.015, 0.018, brass, metal)
  }
  function planter(x: number, z: number, w: number, y = 0, flower = 0xde5236) {
    box(x, y + 0.225, z, w, 0.4, 0.5, 0x725042)
    box(x, y + 0.418, z, w + 0.06, 0.075, 0.56, 0xb58a62)
    box(x, y + 0.448, z, w - 0.04, 0.044, 0.43, 0x35271b)
    for (let j = 0; j < w * 16; j++) {
      const px = x + jitter((w - 0.085) / 2),
        pz = z + jitter(0.18),
        cy = y + 0.54 + rand() * 0.085
      for (let side = 0; side < 3; side++)
        add(
          sheet,
          leaves,
          j % 2 ? 0x506838 : 0x8f9843,
          px,
          cy,
          pz,
          0.48,
          0.37,
          1,
          jitter(1.3),
          j + side * 1.05,
          0.4,
        )
      if (j % 2 === 0) {
        for (let k = 0; k < 5; k++)
          add(
            blossom,
            stone,
            j % 4 ? flower : ivory,
            px + 0.036 * Math.cos(k * 1.257),
            cy + 0.105,
            pz + 0.036 * Math.sin(k * 1.257),
            0.066,
            0.048,
            0.062,
            k * 0.54,
            j,
            k,
          )
        add(blossom, stone, 0xe3aa50, px, cy + 0.123, pz, 0.045, 0.033, 0.046)
      }
    }
    if (y === 0) {
      blob(x, z, w * 1.7, 1.3)
      block(x, z, w, 0.54)
    }
  }
  function garden(x: number, z: number, size = 1) {
    front(x, z)
    blob(0, 0, 3 * size, 2.8 * size)
    cylinder(0, 0.012, 0, 0.66 * size, 0.034, dark)
    cylinder(0, 0.032, 0, 0.55 * size, 0.019, 0x594338, stone)
    block(0, 0, size * 0.91, size * 0.91)
    // Smooth trunk, exposed roots, crooked forks and sparse lower limbs.
    function limb(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, d: number) {
      const dx = x2 - x1,
        dy = y2 - y1,
        dz = z2 - z1,
        span = Math.hypot(dx, dy, dz)
      add(
        twig,
        barkMat,
        0xfff1da,
        ((x1 + x2) * size) / 2,
        ((y1 + y2) * size) / 2,
        ((z1 + z2) * size) / 2,
        d * size,
        span * size,
        d * size,
        Math.atan2(dz, dy),
        0,
        -Math.asin(dx / span),
      )
    }
    const bend = jitter(0.16)
    limb(0, 0, 0, bend, 2.36, 0.06, 0.38)
    limb(bend, 2.24, 0.06, -bend, 4.58, -0.11, 0.179)
    const shades = [0x3e653b, 0x628447, 0x92a352, 0xb2b864]
    for (let i = 0; i < 9; i++) {
      const theta = 2.39996 * i + jitter(0.18)
      const ox = Math.cos(theta),
        oz = Math.sin(theta),
        r = 1.19 - i * 0.056
      const hx = bend + ox * 0.61,
        hy = 2.04 + i * 0.2,
        hz = 0.06 + oz * 0.47
      limb(ox * 0.45, 0.035, oz * 0.45, 0, 0.62, 0, 0.121)
      limb(bend, Math.max(1.53, hy - 0.87), 0.06, hx, hy, hz, 0.11)
      for (let j = 0; j < 2; j++) {
        const angle = theta + (j === 0 ? -0.41 : 0.41)
        const bx = Math.cos(angle) * r,
          by = hy + 0.85 + jitter(0.33),
          bz = Math.sin(angle) * r
        limb(hx, hy, hz, bx, by, bz, 0.065)
        for (let k = 0; k < 14; k++) {
          const a = rand() * PI * 2,
            b = Math.acos(jitter(1)),
            radius = 0.24 + rand() * 0.55
          const dx = radius * Math.cos(a) * Math.sin(b),
            dy = radius * Math.cos(b),
            dz = radius * Math.sin(a) * Math.sin(b)
          const width = size * (1.02 + rand() * 0.55)
          add(
            sheet,
            leaves,
            shades[dy > 0.08 ? (k % 3) + 1 : k % 2],
            (bx + dx) * size,
            (by + dy) * size,
            (bz + dz) * size,
            width,
            width,
            1,
            jitter(1.48),
            a + rand(),
            k,
          )
        }
      }
    }
  }
  function streetLamp(x: number, z: number) {
    front(x, z)
    block(0, 0, 0.38, 0.38)
    add(floor, nightLight, 0xffeed4, 0, 0.024, 0, 6.7, 1, 5.4)
    blob(0, 0, 0.96, 0.94)
    cylinder(0, 0.33, 0, 0.126, 0.66, dark)
    cylinder(0, 1.94, 0, 0.058, 3.3, dark)
    for (const y of [0.07, 0.66, 3.23, 3.39])
      cylinder(0, y, 0, 0.14, 0.065, y === 3.23 ? brass : dark)
    add(cone, light, ivory, 0, 3.68, 0, 0.4, 0.5, 0.4, PI)
    for (let j = 0; j < 4; j++)
      cylinder(Math.cos((j * PI) / 2) * 0.18, 3.69, Math.sin((j * PI) / 2) * 0.18, 0.016, 0.55, dark)
    add(cone, metal, dark, 0, 4.025, 0, 0.59, 0.21, 0.59)
    cylinder(0, 4.17, 0, 0.06, 0.21, brass)
  }

  // No road/pavement decals sharing a depth. U and V are based on world
  // coordinates to keep metres per texel uniform through the intersection.
  const asphalt = new T.MeshStandardMaterial({
    map: asphaltMap,
    roughness: 0.88,
    bumpMap: asphaltMap,
    bumpScale: 0.006,
  })
  asphaltMap.wrapS = asphaltMap.wrapT = T.RepeatWrapping
  function paving(x0: number, z0: number, x1: number, z1: number, road = false) {
    const geo = new T.PlaneGeometry(x1 - x0, z1 - z0)
      .rotateX(-PI / 2)
      .translate((x0 + x1) / 2, road ? -0.045 : -0.004, (z0 + z1) / 2)
    const vertex = geo.attributes.position
    for (let i = 0; i < 4; i++) geo.attributes.uv.setXY(i, vertex.getX(i) / 4, -vertex.getZ(i) / 4)
    const floorMesh = new T.Mesh(geo, road ? asphalt : groundMat)
    floorMesh.receiveShadow = true
    group.add(floorMesh)
  }
  paving(-30, -30, 66, 8)
  paving(-30, 14, junction - 2.72, 30)
  paving(junction + 2.72, 14, 41.28, 30)
  paving(41.28, 14, 46.72, 30, true)
  paving(46.72, 14, 66, 30)
  paving(-30, 8, 66, 14, true)
  paving(junction - 2.72, 14, junction + 2.72, 30, true)
  const curb = 0xc1b9ae
  for (let i = -30; i < 66; i++) {
    box(i + 0.5, -0.036, 7.93, 0.988, 0.095, 0.24, curb)
    if (Math.abs(i + 0.5 - junction) > 3.14 && Math.abs(i + 0.5 - 44) > 3.14)
      box(i + 0.5, -0.036, 14.07, 0.988, 0.095, 0.24, curb)
    if (i % 3 === 0 && Math.abs(i - junction) > 3 && crossings.every((x) => Math.abs(x - i) > 2.08))
      box(i, -0.037, 11, 1.48, 0.005, 0.073, 0xefe3c2)
    if (i % 6 === 0)
      for (let j = 0; j < 6; j++) box(i + j * 0.077, -0.034, 8.33, 0.033, 0.006, 0.27, dark)
  }
  for (let i = 0; i < 16; i++) {
    for (const side of [-1, 1])
      box(junction + side * 2.77, -0.037, 14.5 + i, 0.19, 0.091, 0.985, curb)
    if (i % 3 === 0 && i > 4) box(junction, -0.036, 14 + i, 0.084, 0.005, 1.44, ivory)
  }
  box(junction + 1.31, -0.033, 14.67, 2.4, 0.006, 0.165, ivory)
  for (let i = 0; i < 8; i++) box(junction - 2.2 + i * 0.625, -0.035, 16.92, 0.29, 0.008, 1.8, ivory)
  for (const p of parking) {
    block(p.x,p.z,p.w,p.d)
    if(bays.some(i=>p===parking[i])){
      for(const s of [-1,1]){
       box(p.x+2.18*s,.012,p.z,.11,.012,2.05,brass)
       box(p.x+1.79*s,.012,p.z+1,.8,.012,.1,brass)
      }
    }
    for (const s of [-1, 1]) box(p.x + s * 2.32, 0.006, p.z, 0.062, 0.008, 2.18, ivory)
    box(p.x, 0.006, p.z + 1.123, 4.7, 0.008, 0.064, ivory)
  }
  for (const x of crossings) {
    for (let i = 0; i < 9; i++) box(x, -0.033, 8.55 + i * 0.61, 2.48, 0.008, 0.32, 0xece4d5)
    for (const side of [-1, 1]) {
      box(x - 2.06 * side, -0.034, 11 + side * 1.48, 0.152, 0.008, 2.69, ivory)
      const px = x - 1.53 * side,
        pz = side === 1 ? 14.43 : 7.57
      block(px, pz, 0.32, 0.32)
      cylinder(px, 1.39, pz, 0.048, 2.78, dark)
      cylinder(px, 0.33, pz, 0.116, 0.657, dark)
      box(px, 2.7, pz, 0.28, 0.981, 0.382, dark)
      box(px, 1.69, pz, 0.284, 0.579, 0.24, dark)
      for (let i = 0; i < 3; i++) {
        const y = 2.998 - i * 0.296
        add(
          axis,
          glassSignal[i],
          0xffffff,
          px - side * 0.146,
          y,
          pz,
          0.207,
          0.036,
          0.207,
          0,
          0,
          PI / 2,
        )
        box(px - side * 0.198, y + 0.124, pz, 0.148, 0.023, 0.27, dark)
      }
      for (let i = 0; i < 2; i++)
        add(
          axis,
          walkers[i],
          0xffffff,
          px,
          1.807 - i * 0.232,
          pz - side * 0.129,
          0.162,
          0.036,
          0.162,
          PI / 2,
        )
      for (let k = 0; k < 2; k++) {
        const cx = x + (k === 0 ? -1.06 : 1.06)
        for (let n = -2; n <= 2; n++) box(cx + n * 0.095, 0.01, pz, 0.051, 0.012, 0.35, 0xd19c57)
      }
    }
  }
  function wheat(x: number, y: number, z: number, s: number) {
    box(x, y, z, 0.022 * s, 0.43 * s, 0.025, brass, metal)
    for (let j = 0; j < 4; j++)
      for (const side of [-1, 1]) {
        add(
          ball,
          metal,
          0xe8bb6b,
          x + side * 0.047 * s,
          y + (j - 0.85) * 0.09 * s,
          z,
          0.065 * s,
          0.154 * s,
          0.035,
          0,
          0,
          -side * 0.65,
        )
      }
    add(ball, metal, 0xe7be75, x, y + 0.292 * s, z, 0.067 * s, 0.143 * s, 0.03)
  }
  function pane(x: number, z: number, w: number) {
    const frame = 0x112927
    box(x, 1.485, z, w, 2.04, 0.029, 0x92caca, glass)
    for (const height of [0.45, 2.09, 2.49]) box(x, height, z + 0.02, w + 0.06, 0.064, 0.105, frame)
    for (const side of [-1, 1]) {
      box(x + side * w * 0.5, 1.479, z, 0.077, 2.14, 0.113, frame)
      box(x + side * w * 0.5, 1.495, z + 0.065, 0.019, 2.059, 0.012, brass, metal)
    }
    box(x, 0.244, z, w, 0.48, 0.155, green)
    box(x, 0.26, z + 0.077, w - 0.17, 0.278, 0.025, 0x0d302b)
    box(x, 0.26, z + 0.091, w - 0.25, 0.205, 0.023, 0x205147)
    box(x, 0.5, z + 0.038, w, 0.054, 0.148, brass, metal)
  }
  root = facade
  front(0, 4)
  // Deep lintel and brass sign, a continuous overhang and metal roof.
  box(0, 3.006, -0.015, 10.14, 1.016, 0.32, green)
  box(0, 3.404, 0.167, 10.32, 0.13, 0.26, 0x244d43)
  box(0, 3.537, 0.144, 10.48, 0.16, 0.412, ivory)
  box(0, 3.426, 0.301, 10.28, 0.043, 0.03, brass, metal)
  box(0, 2.602, 0.162, 10.22, 0.14, 0.24, 0x112e29)
  box(0, 2.64, 0.285, 10.22, 0.025, 0.03, brass, metal)
  box(0, 3.51, -4, 10.45, 0.19, 8.48, 0x525a59, metal)
  // Horizontal drip edges and warm soffit battens.
  box(0, 3.684, -8.13, 10.41, 0.185, 0.118, green)
  for (const side of [-1, 1]) box(5.162 * side, 3.684, -4, 0.098, 0.185, 8.356, green)
  for (let i = -10; i <= 10; i++) box(i * 0.49, 3.624, -4, 0.033, 0.066, 8.42, 0x627274, metal)
  for (const z of [-6.3, -2.12]) {
    box(-0.55, 3.736, z, 4.52, 0.236, 1.9, 0x303b3a, metal)
    box(-0.55, 3.856, z, 4.332, 0.062, 1.7, 0x629197, enamel)
    for (let i = -3; i < 4; i++) box(-0.55 + i * 0.686, 3.896, z, 0.048, 0.05, 1.74, 0x354542, metal)
  }
  for (const x of [-4.911, -1.448, 1.985, 4.03, 4.927]) {
    box(x, 1.26, 0, 0.173, 2.52, 0.312, green)
    box(x, 1.34, 0.162, 0.08, 2.226, 0.038, 0x245548)
    for (const h of [0.123, 2.48]) box(x, h, 0.055, 0.247, 0.212, 0.368, green)
    for (const h of [0.25, 2.36]) box(x, h, 0.062, 0.253, 0.026, 0.372, brass, metal)
  }
  for (let i = 0; i < 4; i++) pane(-4.043 + i * 1.697, 0, 1.621)
  pane(4.483, 0, 0.73)
  // Recessed passage from x=2.075 to x=3.925. The display does not block it.
  for (const x of [2.127, 3.888]) box(x, 1.204, 0.086, 0.041, 2.372, 0.18, brass, metal)
  box(3, 2.44, 0.042, 1.815, 0.16, 0.24, green)
  box(3, 2.358, 0.12, 1.832, 0.026, 0.08, brass, metal)
  box(3, 0.005, 0.42, 1.737, 0.023, 0.75, 0x4b5d50)
  for (let i = -6; i <= 6; i++) box(3 + i * 0.123, 0.019, 0.42, 0.019, 0.006, 0.693, 0x24382f)
  for (const x of [-3.185, 0.238]) awning(x, 2.538, 3.321, 0.87, green)
  for (const x of [-4.48, 4.42]) {
    for (const h of [2.83, 3.191]) box(x, h, 0.154, 0.538, 0.021, 0.033, brass, metal)
    add(ball, metal, brass, x, 3.008, 0.178, 0.093, 0.093, 0.07)
  }
  sign('MIEZ', -0.04, 3.045, 0.181, 3.7, 0.72, '#f6d792', true)
  sign('PÂINE   •   MAIA', -2.94, 3.018, 0.179, 2.04, 0.314)
  sign('ATELIER   №  03', 2.984, 3.018, 0.179, 2.02, 0.314)
  for (const x of [-1.663, 1.665]) wheat(x, 2.967, 0.189, 1.027)
  for (const x of [-3.095, -0.02, 3.066]) {
    box(x, 3.419, 0.486, 0.04, 0.041, 0.564, dark, metal)
    cylinder(x, 3.34, 0.753, 0.025, 0.144, dark)
    add(cone, metal, green, x, 3.241, 0.747, 0.286, 0.127, 0.311)
    cylinder(x, 3.17, 0.747, 0.113, 0.036, ivory, light)
  }
  front(5, 0, PI / 2)
  for (let i = 0; i < 5; i++) pane(-3.2 + i * 1.6, 0, 1.55)
  box(0, 3, 0, 8.14, 1.01, 0.2, green)
  box(0, 3.533, 0, 8.54, 0.156, 0.45, ivory)
  box(0, 3.4, 0.15, 8.35, 0.098, 0.214, brass, metal)
  sign('MIEZ', 0, 3.021, 0.12, 3.46, 0.75, '#f7d995', true)
  for (let i = -2; i <= 2; i++) box(i * 1.6 - 0.8, 1.303, 0.042, 0.135, 2.606, 0.183, green)
  front(0, 0)
  root = group
  for (const x of [-4.235, -0.375]) planter(x, 4.44, 1.28)
  // Freestanding pavement chalk board with walnut easel.
  front(1.026, 4.983, -0.24)
  block(0, 0, 0.782, 0.539)
  for (const side of [-1, 1])
    for (const facing of [-1, 1])
      box(0.327 * side, 0.615, 0.118 * facing, 0.051, 1.24, 0.047, walnut, stone, -facing * 0.21)
  box(0, 0.697, 0.129, 0.669, 0.997, 0.058, walnut, stone, -0.21)
  box(0, 0.697, 0.17, 0.589, 0.886, 0.032, 0x1d3532, stone, -0.21)
  for (const [row, text] of ['MIEZ', 'PÂINE', 'CU MAIA'].entries())
    sign(text, 0, 0.94 - row * 0.209, 0.166 + row * 0.045, 0.49, 0.168)
  blob(0, 0, 1.042, 0.768)
  front()

  // Narrow townhouses, stone string courses, inset sash lights and railings.
  const shopNames = ['FLORA', 'CAFEA', 'LIBRAR', 'BIROU', 'FORMA', 'VINURI', 'PIAȚA', 'NORD']
  const plaster = [0xd5ae8b, 0xe7d5b8, 0xbca791, 0xdda478, 0xe2d9bc, 0xabafa2]
  const shopPaint = [0x30594c, 0x784433, 0x293f51, 0x505444, 0x853e2d, 0x30494b, 0x6f5843, 0x3a4e5a]
  const detail = new T.Group()
  const windows = detail
  group.add(detail)
  const row = { walls: new T.Group(), trims: detail }
  group.add(row.walls)
  const buildings: T.Box3[] = [],
    hidden: boolean[] = []
  const observer = new T.Vector3(),
    ray = new T.Ray(),
    hit = new T.Vector3()
  function faceStreet(player: RoadUser, camera: T.Vector3) {
    observer.copy(camera)
    const to = ray.direction.set(player.x, 1.28, player.z).sub(camera)
    const length = to.length()
    to.normalize()
    ray.origin.copy(camera)
    buildings.forEach((box, i) => {
      hidden[i] =
        box.containsPoint(camera) || (!!ray.intersectBox(box, hit) && hit.distanceTo(camera) < length)
    })
  }
  function terrace(x: number, z: number, w: number, depth: number, id: number, reverse = false) {
    const end = z + depth * (reverse ? 1 : -1)
    moduleId =
      buildings.push(
        new T.Box3(
          new T.Vector3(x - w / 2, 0, Math.min(z, end) - 0.25),
          new T.Vector3(x + w / 2, 4 + (2 + ((id + 1) % 3)) * 2.954, Math.max(z, end) + 0.25),
        ),
      ) - 1
    root = row.walls
    front(x, z, reverse ? PI : 0)
    block(0, -depth / 2, w, depth)
    const levels = 2 + ((id + 1) % 3),
      h = 3.43 + levels * 2.954
    const paint = shopPaint[id % 8],
      surface = plaster[(id * 5 + 3) % 6]
    box(0, h / 2, -depth / 2, w, h, depth, surface, plasterMat)
    blob(0, 0.114, w * 1.4, 1.84)
    box(0, 3.15, 0.026, w - 0.193, 0.573, 0.24, paint)
    for (const y of [0.156, 2.826, 3.496, h - 0.23, h - 0.02])
      box(0, y, 0.069, w, 0.17, 0.283, y === 2.826 ? paint : ivory)
    for (const side of [-1, 1]) {
      box(side * (w / 2 - 0.23), h / 2, 0.065, 0.276, h, 0.191, ivory)
      box(side * (w / 2 - 0.22), 1.48, 0.147, 0.289, 3.09, 0.248, paint)
      for (let k = 0; k < levels; k++)
        box(side * (w / 2 - 0.202), 4.357 + k * 2.954, 0.169, 0.44, 0.211, 0.32, ivory)
    }
    box(0, h + 0.225, -depth / 2, w - 0.015, 0.43, depth + 0.315, 0x646260)
    box(w * 0.25, h + 0.855, -depth * 0.3, 0.81, 0.962, 0.791, 0x916b54)
    box(w * 0.25, h + 1.326, -depth * 0.3, 0.943, 0.17, 0.924, ivory)
    const bays = Math.max(2, Math.round(w / 2.58)),
      inner = w - 0.951
    const bay = inner / bays
    for (let j = 0; j < bays; j++) {
      const px = bay * (j + 0.5 - bays / 2)
      box(px, 1.47, 0.051, bay - 0.09, 2.54, 0.156, paint)
      box(px, 1.55, 0.138, bay - 0.281, 2.12, 0.077, 0xb8a686, (id + j) % 2 ? windowsMat : apartment)
      box(px, 2.206, 0.186, bay - 0.215, 0.038, 0.039, brass, metal)
      box(px, 1.542, 0.186, 0.039, 2.139, 0.039, paint)
      box(px, 0.309, 0.111, bay - 0.114, 0.319, 0.214, paint)
      for (let k = 0; k < levels; k++) {
        const y = 4.974 + k * 2.954
        box(px, y, 0.065, 1.382, 2.19, 0.218, ivory)
        box(px, y, 0.177, 1.175, 1.985, 0.046, 0x635346)
        box(
          px,
          y,
          0.206,
          1.085,
          1.896,
          0.023,
          id % 3 === 2 && j === 0 && k === 0 ? 0xfac796 : 0xe4e3de,
          (id + j + k) % 3 ? apartment : windowsMat,
        )
        box(px, y - 1.105, 0.15, 1.586, 0.112, 0.404, ivory)
        root = row.trims
        box(px, y, 0.253, 0.052, 1.901, 0.049, ivory)
        box(px, y + 0.374, 0.255, 1.175, 0.048, 0.048, ivory)
        if ((id + j) % 3 === 0) {
          for (const side of [-1, 1]) box(px + 0.854 * side, y, 0.171, 0.338, 2.11, 0.115, paint)
        }
        if (k === 0 && (id + j) % 2 === 0) {
          box(px, y - 1.12, 0.46, 1.889, 0.114, 0.78, ivory)
          box(px, y - 0.32, 0.826, 1.816, 0.065, 0.056, dark)
          for (let bar = 0; bar < 9; bar++)
            box(px + (0.22 * bar - 0.875), y - 0.707, 0.827, 0.022, 0.758, 0.023, dark)
        }
        root = row.walls
      }
    }
    if (id % 2 === 0) awning(0, 2.824, w - 0.69, 0.72, paint)
    if (id % 3 === 0) {
      // A covered arcade, with a floating second ledge above the display glass.
      box(0, 2.853, 0.399, w - 0.15, 0.118, 0.727, paint)
      box(0, 2.92, 0.657, w - 0.372, 0.033, 0.176, brass, metal)
    }
    if (id % 3 === 1) {
      box(0, h + 0.426, -0.035, w - 0.26, 0.31, 0.295, paint)
      for (const side of [-1, 1])
        box(side * (w * 0.5 - 0.25), h + 0.511, -0.035, 0.22, 0.64, 0.34, ivory)
    }
    sign(shopNames[id % 8], 0, 3.139, 0.174, 2.817, 0.486, undefined, id % 2 === 1)
    root = group
    moduleId = -1
  }
  for (const side of [-1, 1]) {
    terrace(19.42 * side, 3.43, 8.64, 8.67, side === 1 ? 2 : 3)
    terrace(27.5 * side, 3.43, 7.52, 8.67, side === 1 ? 4 : 5)
    terrace(17.62 * side, -12.9, 8.158, 9.1, side === 1 ? 3 : 7)
    terrace(9.24 * side, -12.9, 8.602, 9.1, side === 1 ? 6 : 4)
    terrace(25.79 * side, -12.9, 8.158, 9.1, side === 1 ? 2 : 1)
  }
  terrace(0, -12.9, 9.84, 9.1, 5)
  for (let i = -3; i <= 3; i++) if (i !== -1) terrace(i * 8.226, 18.7, 8.204, 9.6, i + 6, true)
  terrace(junction, 28.72, 8.2, 4.18, 1, true)
  for (let k = 0; k < 4; k++) terrace(34 + k * 8, -12.9, 7.98, 9.1, k + 2)
  for (const x of [32.8, 38.35, 49.59, 55.14, 60.69])
    terrace(x, 18.7, 5.52, 9.7, Math.floor(x) % 7, true)
  terrace(44, 29.2, 5.87, 4, 3, true)
  terrace(60, 3.4, 8.5, 8.6, 6)
  for (const x of [29.8, 32.1, 40.8, 47.3, 55.9, 59.7]) {
    garden(x, 7.24, 0.82)
    streetLamp(x - 1, 7.39)
  }
  for (const x of [34.4, 39, 48.1, 54]) garden(x, 15.6, 0.93)
  front(44, 0)
  block(0, -0.67, 3.47, 3.47)
  cylinder(0, 0.23, -0.67, 1.72, 0.46, ivory)
  cylinder(0, 0.46, -0.67, 1.55, 0.03, 0x538e9e, glass)
  cylinder(0, 0.8, -0.67, 0.21, 1.45, brass, metal)
  cylinder(0, 1.4, -0.67, 0.86, 0.14, ivory)
  for (let i = 0; i < 16; i++) {
    let a = (i * PI) / 8
    cylinder(Math.cos(a) * 0.76, 0.93, Math.sin(a) * 0.76 - 0.67, 0.025, 0.89, 0x98c6dd, glass)
  }
  front()
  for (let i = 0; i < 14; i++) {
    if (i > 3 && i % 3 === 0) box(44, -0.034, 14 + i, 0.095, 0.007, 1.65, ivory)
    for (const side of [-1, 1]) box(44 + side * 2.77, -0.037, 14.5 + i, 0.19, 0.091, 0.985, curb)
  }
  for (let i = 0; i < 8; i++) box(41.8 + i * 0.625, -0.035, 16.92, 0.29, 0.008, 1.8, ivory)
  // A pedestrian passage into the planted court behind the bakery.
  for (const x of [-19, -8, 0, 8, 19]) {
    garden(x, -10.854, 1.18)
  }
  for (const [x, z] of [
    [-24, 7.188],
    [-12, 7.254],
    [-5.966, 7.241],
    [6.784, 7.283],
    [15.692, 7.328],
    [23, 7.283],
    [-17.72, 15.26],
    [-12.39, 15.05],
    [5.851, 15.077],
    [14.848, 15.179],
    [20.965, 15.31],
  ])
    garden(x, z, 0.85 + rand() * 0.17)
  for (const x of [-19.044, -8.371, 8.938, 18.015]) streetLamp(x, 7.429)
  for (const x of [-24.145, -16.725, -4.157, 7.07, 16.437, 21.205]) streetLamp(x, 14.673)
  for (const x of [-18, -12, -5.4, 5.4, 12, 18, 40, 48, 55]) {
    front(x, -9.183)
    block(0, 0, 1.926, 0.572)
    for (let i = -2; i <= 2; i++) box(0, 0.497, 0.114 * i, 1.902, 0.051, 0.102, walnut)
    for (let i = 0; i < 3; i++) box(0, 0.694 + 0.126 * i, -0.271, 1.902, 0.109, 0.046, walnut)
    for (const side of [-1, 1]) {
      box(0.821 * side, 0.243, 0.149, 0.064, 0.486, 0.056, dark)
      box(0.821 * side, 0.477, -0.23, 0.064, 0.954, 0.056, dark)
    }
    blob(0, 0, 3.095, 1.374)
  }
  // A few warm bistro tables, narrow enough for pedestrians on either side.
  for (const x of [-21.357, -18.451, -13.76, -9.2, 14.02, 20.885]) {
    front(x, 4.94)
    block(0, 0, 2.32, 1.26)
    cylinder(0, 0.796, 0, 0.468, 0.062, walnut, stone)
    cylinder(0, 0.39, 0, 0.057, 0.78, dark)
    cylinder(0, 0.045, 0, 0.256, 0.056, dark)
    cylinder(0, 0.904, 0, 0.077, 0.185, ivory, stone)
    add(bush, stone, 0x5a7d47, 0, 1.063, 0, 0.245, 0.242, 0.257)
    for (const side of [-1, 1]) {
      const px = 0.82 * side
      cylinder(px, 0.438, 0, 0.254, 0.085, green, stone)
      for (const dz of [-0.158, 0.158]) {
        box(px + 0.185 * side, 0.444, dz, 0.033, 0.888, 0.033, dark)
        box(px - 0.185 * side, 0.228, dz, 0.033, 0.456, 0.033, dark)
      }
      box(px + 0.18 * side, 0.81, 0, 0.068, 0.218, 0.462, green)
    }
    blob(0, 0, 3.2, 1.753)
  }
  front()
  // Close the far perimeter, leaving a continuous road through both ends.
  for (const side of [-1, 1]) {
    front(side === 1 ? 65.2 : -28.89, 11, (-side * PI) / 2)
    for (let i = -5; i <= 5; i++) {
      if (i === 0) continue
      const w = 7.35,
        height = 6 + rand() * 9
      box(i * 7.4, height / 2, -1.5, w, height, 3, plaster[i + 5 < 6 ? i + 5 : i - 1], plasterMat)
      box(i * 7.4, height - 0.36, 0.041, w, 0.35, 0.26, ivory)
      for (let j = -1; j <= 1; j++)
        for (let k = 0; k < 3 && 2.6 + k * 2.87 < height; k++) {
          box(i * 7.4 + j * 1.94, 1.65 + k * 2.87, 0.024, 1.141, 1.88, 0.11, 0xadbdc0, windowsMat)
        }
    }
  }
  front()
  // Keep the low draw count of material batches, but submit only spatial
  // cells intersecting the view. Conservative boxes include the footprint
  // of a cast shadow, avoiding a disappearing branch just off screen.
  const filters: ((view: T.Frustum) => void)[] = []
  function partition(mesh: T.InstancedMesh, items: Item[], trim: boolean) {
    if (items.length < 12 && items[0].module < 0) return
    const cells = new Map<string, { box: T.Box3; items: Item[]; visible: boolean; band: number }>()
    mesh.geometry.computeBoundingBox()
    const box = new T.Box3()
    for (const item of items) {
      const e = item.matrix.elements
      const key = item.module + ':' + Math.floor(e[12] / 5) + ',' + Math.floor(e[14] / 5)
      if (!cells.has(key)) cells.set(key, { box: new T.Box3(), items: [], visible: true, band: 0 })
      const cell = cells.get(key)!
      box.copy(mesh.geometry.boundingBox!).applyMatrix4(item.matrix)
      if (mesh.castShadow) {
        const height = Math.max(0, box.max.y)
        box.min.x -= height * 0.66
        box.min.z -= height * 0.63
        box.min.y = Math.min(0, box.min.y)
      }
      cell.box.union(box.expandByScalar(0.18))
      cell.items.push(item)
    }

    const chunks = [...cells.values()]
    filters.push((view) => {
      let changed = false
      for (const chunk of chunks) {
        const visible = !hidden[chunk.items[0].module] && view.intersectsBox(chunk.box)
        if (visible && (trim || mesh.material === leaves)) {
          const band = detailBand(chunk.band, chunk.box.distanceToPoint(observer))
          if (band !== chunk.band) {
            chunk.band = band
            changed = true
          }
        }
        if (chunk.visible !== visible) {
          changed = true
          chunk.visible = visible
        }
      }
      if (!changed) return
      let n = 0
      for (const chunk of chunks)
        if (chunk.visible)
          for (const [i, item] of chunk.items.entries()) {
            if (chunk.band && i % (chunk.band === 1 ? 4 : 2) === 1) continue
            mesh.setMatrixAt(n, item.matrix)
            mesh.setColorAt(n++, item.color)
          }
      mesh.count = n
      mesh.visible = n > 0
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    })
  }
  for (const [container, geometries] of layers) {
    for (const [geometry, materials] of geometries) {
      for (const [material, instances] of materials) {
        const mesh = new T.InstancedMesh(geometry, material, instances.length)
        for (let i = 0; i < instances.length; i++) {
          mesh.setMatrixAt(i, instances[i].matrix)
          mesh.setColorAt(i, instances[i].color)
        }
        mesh.castShadow =
          material !== ao &&
          material !== glass &&
          material !== signMat &&
          geometry !== floor &&
          container !== detail &&
          material !== leaves &&
          material !== windowsMat
        mesh.receiveShadow = material !== ao
        mesh.computeBoundingSphere()
        mesh.name =
          material === signMat
            ? 'Firmă'
            : material === leaves
              ? 'Tei'
              : material === ao
                ? 'Contact'
                : 'Arhitectură'
        partition(mesh, instances, container === detail)
        container.add(mesh)
      }
    }
  }
  const fleet = new T.Group()
  group.add(fleet)
  const updateFleet = motorPool(fleet, ao)
  function update(seconds: number, night: number, people: readonly RoadUser[], view?: T.Frustum,driver?:RoadTest) {
    const state = lightState(seconds)
    const order = { red: 0, amber: 1, green: 2 }[state]
    glassSignal.forEach((m, i) =>
      m.color.setHex(lampColors[i]).multiplyScalar(order === i ? 1.37 : 0.066),
    )
    const walk = walkSignal(seconds) ? 1 : 0
    walkers.forEach((m, i) =>
      m.color.setHex(i ? 0x4fffd4 : 0xfb3824).multiplyScalar(walk === i ? 1.38 : 0.061),
    )
    light.emissiveIntensity = 0.18 + night * 3.35
    apartment.emissiveIntensity = night * 3.4
    signMat.emissive.setHex(0xffde9e)
    signMat.emissiveIntensity = night * 0.92
    nightLight.opacity = night * 0.46
    if (view) for (const filter of filters) filter(view)
    if (fleet.visible) updateFleet(seconds,people,night,view,driver)
  }
  update(0, 0, [])
  return { group, facade, obstacles, windows, update, fleet, faceStreet }
}
