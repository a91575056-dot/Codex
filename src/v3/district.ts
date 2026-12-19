import * as T from 'three'

type Block = { x: number; z: number; w: number; d: number }
type Item = { matrix: T.Matrix4; color: T.Color }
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
    t.anisotropy = 4
    return t
  }
  const groundMap = paint(512, 512, (c) => {
    c.fillStyle = '#a7a199'
    c.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 8; j++)
      for (let i = -1; i < 6; i++) {
        const x = ((i + (j % 2) / 2) * 512) / 6,
          y = j * 64
        const lit = rand() * 14 + 201
        c.fillStyle = 'rgb(' + [lit + 6, lit, lit - 7].join(',') + ')'
        c.fillRect(x + 1, y + 1, 84, 62.8)
        c.fillStyle = '#ffffff78'
        c.fillRect(x + 1, y + 1, 84, 1.3)
        c.fillStyle = '#65594c49'
        c.fillRect(x + 1, y + 62, 84, 1.6)
        for (let k = 0; k < 28; k++) {
          c.fillStyle = k % 2 ? '#ffffff21' : '#736a581b'
          c.fillRect(x + rand() * 84, y + rand() * 62, rand() * 3, 0.8)
        }
      }
  })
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
  const canopyMap = paint(128, 128, (c) => {
    for (let j = 0; j < 60; j++) {
      c.fillStyle = ['#eaeec8', '#cad88c', '#ecf7a8', '#ffffde'][j % 4]
      const a = rand() * PI * 2,
        r = rand() ** 0.67 * 50,
        x = 64 + r * Math.cos(a),
        y = 64 + r * Math.sin(a)
      c.beginPath()
      c.ellipse(x, y, 7 + rand() * 8, 4 + rand() * 4, a + 0.3, 0, 2 * PI)
      c.fill()
    }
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
    alphaTest: 0.44,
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
  const bush = new T.IcosahedronGeometry(0.5)
  const sheet = new T.PlaneGeometry()
  const floor = new T.PlaneGeometry().rotateX(-PI / 2)
  const layers = new Map<T.Group, Map<T.BufferGeometry, Map<T.Material, Item[]>>>()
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
    geom.get(m)!.push({ matrix: dummy.matrix.clone().premultiply(origin), color: new T.Color(color) })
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
        w / n + 0.001,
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
    for (let j = 0; j < 9 * w; j++) {
      const px = x + jitter((w - 0.13) / 2),
        pz = z + jitter(0.15)
      add(
        bush,
        stone,
        j % 2 ? 0x4b7539 : 0x6f8b44,
        px,
        y + 0.545,
        pz,
        0.28,
        0.19 + rand() * 0.23,
        0.32,
        0.32,
        j,
        0,
      )
      if (j % 2 === 0) add(bush, stone, j % 4 ? flower : ivory, px, y + 0.716, pz, 0.13, 0.12, 0.13)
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
    block(0, 0, 0.7 * size, 0.7 * size)
    add(cone, stone, 0x755236, 0, 1.52 * size, 0, 0.32 * size, 3 * size, 0.32 * size, 0, 0, 0.02)
    const shades = [0x486838, 0x648742, 0x9ba757, 0x73933c]
    for (let i = 0; i < 7; i++) {
      const theta = 2.4 * i
      const ox = Math.cos(theta) * size,
        oz = Math.sin(theta) * size
      const bx = i === 6 ? 0 : ox,
        bz = i === 6 ? 0 : oz
      const by = size * (i === 6 ? 4.65 : 3.2 + jitter(0.36))
      const length = Math.hypot(bx, bz, by - 1.65 * size)
      add(
        cone,
        stone,
        0x654834,
        bx * 0.5,
        (by + 1.65 * size) * 0.5,
        bz * 0.5,
        0.144 * size,
        length,
        0.144 * size,
        Math.atan2(bz, by - 1.65 * size),
        0,
        -Math.asin(bx / length),
      )
      add(
        bush,
        stone,
        shades[i % 3],
        bx * 0.91,
        by,
        bz * 0.91,
        1.24 * size,
        1.31 * size,
        1.22 * size,
        i,
        theta,
        0.2,
      )
      for (let k = 0; k < 39; k++) {
        const a = rand() * PI * 2,
          b = Math.acos(jitter(1)),
          r = (0.63 + rand() * 0.39) * size
        const dx = r * Math.cos(a) * Math.sin(b),
          dy = r * Math.cos(b),
          dz = r * Math.sin(a) * Math.sin(b)
        const extent = (0.76 + rand() * 0.42) * size
        add(
          sheet,
          leaves,
          shades[dy > 0 ? (k % 3) + 1 : k % 2],
          bx + dx,
          by + dy,
          bz + dz,
          extent,
          extent,
          1,
          jitter(PI / 2),
          a + rand(),
          k,
        )
      }
    }
  }
  function streetLamp(x: number, z: number) {
    front(x, z)
    block(0, 0, 0.38, 0.38)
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

  // A cast limestone pavement frame and narrow asphalt roadway.
  function paving(z: number, d: number, y: number, map: T.Texture) {
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.set(60 / 4, d / 4)
    const material = new T.MeshStandardMaterial({
      map,
      roughness: 0.9,
      bumpMap: map,
      bumpScale: 0.007,
    })
    add(floor, material, 0xffffff, 0, y, z, 60, 1, d)
  }
  paving(-11, 38, -0.004, groundMap)
  paving(22, 16, -0.004, groundMap.clone())
  paving(11, 6, -0.045, asphaltMap)
  for (let i = -30; i < 30; i++) {
    for (const z of [7.93, 14.07]) box(i + 0.5, -0.036, z, 0.988, 0.095, 0.24, 0xc4bcb2)
    if (i % 3 === 0) box(i, -0.043, 11, 1.52, 0.004, 0.073, 0xded7bc)
    if (i % 6 === 0)
      for (let j = 0; j < 6; j++) box(i + j * 0.077, -0.041, 8.33, 0.033, 0.006, 0.27, dark)
  }
  for (const x of [3, -15, 19]) {
    for (let i = 0; i < 9; i++) box(x, -0.038, 8.55 + i * 0.61, 2.48, 0.008, 0.32, 0xece4d5)
    for (const z of [7.55, 14.45])
      for (const side of [-1, 1]) {
        const px = x + 1.55 * side
        block(px, z, 0.15, 0.15)
        cylinder(px, 0.38, z, 0.068, 0.76, dark)
        cylinder(px, 0.674, z, 0.074, 0.061, brass)
        add(ball, metal, 0x374034, px, 0.767, z, 0.133, 0.12, 0.133)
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
    sign(text, 0, 0.94 - row * 0.209, 0.16 + row * 0.052, 0.49, 0.168)
  blob(0, 0, 1.042, 0.768)
  front()

  // Narrow townhouses, stone string courses, inset sash lights and railings.
  const shopNames = ['FLORA', 'CAFEA', 'LIBRAR', 'BIROU', 'FORMA', 'VINURI', 'PIAȚA', 'NORD']
  const plaster = [0xd5ae8b, 0xe7d5b8, 0xbca791, 0xdda478, 0xe2d9bc, 0xabafa2]
  const shopPaint = [0x30594c, 0x784433, 0x293f51, 0x505444, 0x853e2d, 0x30494b, 0x6f5843, 0x3a4e5a]
  const detail = new T.Group()
  const windows = new T.LOD()
  windows.name = 'Etaje · detalii apropiate'
  windows.addLevel(detail, 0)
  windows.addLevel(new T.Group(), 33)
  group.add(windows)
  function terrace(x: number, z: number, w: number, depth: number, id: number, reverse = false) {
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
    box(0, h + 0.225, -depth / 2, w + 0.12, 0.43, depth + 0.315, 0x646260)
    box(w * 0.25, h + 0.855, -depth * 0.3, 0.81, 0.962, 0.791, 0x916b54)
    box(w * 0.25, h + 1.326, -depth * 0.3, 0.943, 0.17, 0.924, ivory)
    const bays = Math.max(2, Math.round(w / 2.58)),
      inner = w - 0.951
    const bay = inner / bays
    for (let j = 0; j < bays; j++) {
      const px = bay * (j + 0.5 - bays / 2)
      box(px, 1.47, 0.051, bay - 0.09, 2.54, 0.156, paint)
      box(px, 1.55, 0.138, bay - 0.281, 2.12, 0.077, 0xb8a686, windowsMat)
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
          windowsMat,
        )
        box(px, y - 1.105, 0.15, 1.586, 0.112, 0.404, ivory)
        root = detail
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
        root = group
      }
    }
    if (id % 2 === 0) awning(0, 2.824, w - 0.69, 0.72, paint)
    sign(shopNames[id % 8], 0, 3.139, 0.164, 2.817, 0.486, undefined, id % 2 === 1)
    root = group
  }
  for (const side of [-1, 1]) {
    terrace(11.55 * side, 3.43, 7.1, 8.67, side === 1 ? 0 : 1)
    terrace(19.42 * side, 3.43, 8.64, 8.67, side === 1 ? 2 : 3)
    terrace(27.5 * side, 3.43, 7.52, 8.67, side === 1 ? 4 : 5)
    terrace(17.62 * side, -12.9, 8.158, 9.1, side === 1 ? 3 : 7)
    terrace(9.24 * side, -12.9, 8.602, 9.1, side === 1 ? 6 : 4)
    terrace(25.79 * side, -12.9, 8.158, 9.1, side === 1 ? 2 : 1)
  }
  terrace(0, -12.9, 9.84, 9.1, 5)
  for (let i = -3; i <= 3; i++) terrace(i * 8.226, 18.7, 8.226, 9.6, i + 6, true)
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
    [-20, 15.124],
    [-8, 15.049],
    [0.81, 15.123],
    [10.381, 15.242],
    [22.572, 15.264],
  ])
    garden(x, z, 0.85 + rand() * 0.17)
  for (const x of [-19.044, -8.371, 8.938, 18.015]) streetLamp(x, 7.429)
  for (const x of [-24.145, -13.149, -1.021, 6.987, 16.963, 24.945]) streetLamp(x, 14.673)
  for (const x of [-18, -12, -5.4, 5.4, 12, 18]) {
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
  for (const x of [-21.357, -18.451, -12.473, -9.14, 12.972, 20.885]) {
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
  // Side passages use shuttered windows and climbing plants. Across the
  // road the last city block turns to hide the ends of the finite world.
  for (const side of [-1, 1]) {
    front(8 * side, -0.74, (-side * PI) / 2)
    for (let j = -1; j <= 1; j++) {
      const px = 2.45 * j
      for (let i = 0; i < 3; i++) {
        const y = 1.72 + i * 2.96
        box(px, y, 0.059, 1.25, 1.9, 0.132, ivory)
        box(px, y, 0.145, 1.063, 1.648, 0.052, 0xe6dbc8, windowsMat)
        box(px, y, 0.183, 0.044, 1.733, 0.036, green)
        box(px, y + 0.12, 0.184, 1.07, 0.051, 0.044, green)
        box(px, y - 1, 0.129, 1.54, 0.118, 0.288, ivory)
      }
    }
    front(side * 28.89, 11, (-side * PI) / 2)
    for (let i = -5; i <= 5; i++) {
      const w = 6 + rand() * 3,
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
        container.add(mesh)
      }
    }
  }
  return { group, facade, obstacles, windows }
}
