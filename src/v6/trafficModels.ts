import {bays,type RoadTest} from './car'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { parking, Traffic, type RoadUser } from './traffic.ts'

type Profile = [x: number, half: number, low: number, high: number]
// A sweep along the wheelbase. Each profile locates the rocker panel, waist,
// shoulder and roof independently. The cabin glass is another tapered shell.
function loft(rows: Profile[], cab = false) {
  const outline = cab
    ? [
        [-0.72, 1],
        [0.72, 1],
        [0.82, 0.955],
        [0.976, 0.24],
        [1, 0],
        [-1, 0],
        [-0.976, 0.24],
        [-0.82, 0.955],
      ]
    : [
        [-0.64, 1],
        [0.64, 1],
        [0.87, 0.976],
        [0.965, 0.902],
        [1, 0.77],
        [0.996, 0.46],
        [0.95, 0.15],
        [0.9, 0],
        [-0.9, 0],
        [-0.95, 0.15],
        [-0.996, 0.46],
        [-1, 0.77],
        [-0.965, 0.902],
        [-0.87, 0.976],
      ]
  const vertices: number[] = [],
    indices: number[] = []
  const n = outline.length
  for (const [i, [x, half, low, high]] of rows.entries()) {
    for (const [j, [side, t]] of outline.entries()) {
      vertices.push(x, low + t * (high - low), half * side)
      if (i) {
        const u = i * n + j,
          v = i * n + ((j + 1) % n)
        indices.push(u - n, v - n, u, v - n, v, u)
      }
    }
  }
  for (let i = 1; i < n - 1; i++) {
    const last = (rows.length - 1) * n
    indices.push(0, i, i + 1, last, last + i + 1, last + i)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g.toNonIndexed()
}

function combine(parts: T.BufferGeometry[]) {
  const result = mergeGeometries(parts, false)
  for (const p of parts) p.dispose()
  result.computeBoundingSphere()
  return result
}

function tint(geo: T.BufferGeometry, color: number) {
  const g = geo.index ? geo.toNonIndexed() : geo
  if (g !== geo) geo.dispose()
  g.deleteAttribute('uv')
  const count = g.attributes.position.count,
    c = new T.Color(color)
  const colors = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) c.toArray(colors, i * 3)
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  return g
}
function cube(x: number, y: number, z: number, w: number, h: number, d: number, col: number, rz = 0) {
  return tint(new T.BoxGeometry(w, h, d).rotateZ(rz).translate(x, y, z), col)
}
const charcoal = 0x1a2228,
  alloy = 0xb6bdc2
function chassis(estate = false) {
  const body = loft([
    [-2.075, 0.612, 0.34, 0.74],
    [-2.04, 0.788, 0.25, 0.88],
    [-1.875, 0.87, 0.19, 0.976],
    [-1.51, 0.89, 0.195, 1.012],
    [-0.9, 0.904, 0.17, 1.009],
    [0.1, 0.898, 0.17, 0.967],
    [0.97, 0.888, 0.18, 0.94],
    [1.48, 0.88, 0.204, 0.908],
    [1.8, 0.849, 0.215, 0.865],
    [2.041, 0.739, 0.254, 0.764],
    [2.07, 0.59, 0.327, 0.63],
  ])
  const roof = loft([
    ...(estate
      ? ([
          [-1.71, 0.62, 1.283, 1.36],
          [-1.54, 0.675, 1.38, 1.45],
        ] as [number, number, number, number][])
      : []),
    [-1.017, 0.506, 1.361, 1.399],
    [-0.84, 0.63, 1.396, 1.453],
    [-0.245, 0.654, 1.414, 1.479],
    [0.296, 0.578, 1.366, 1.443],
    [0.455, 0.48, 1.351, 1.374],
  ])
  return combine([body, roof])
}
function trim(estate = false) {
  const f = [
    tint(
      loft(
        [
          [-1.75, 0.672, 0.958, 1.01],
          [estate ? -1.598 : -1.26, 0.764, 0.97, estate ? 1.401 : 1.3],
          [-0.875, 0.79, 0.985, 1.429],
          [-0.225, 0.807, 0.969, 1.467],
          [0.38, 0.807, 0.93, 1.405],
          [1.047, 0.733, 0.921, 0.973],
          [1.146, 0.623, 0.905, 0.928],
        ],
        true,
      ),
      0x263b4d,
    ),
    cube(2.063, 0.461, 0, 0.039, 0.186, 1.02, charcoal),
    cube(2.065, 0.637, 0, 0.032, 0.052, 0.6, alloy),
    cube(-2.069, 0.567, 0, 0.058, 0.168, 0.554, 0xf0eee1),
    cube(-2.073, 0.358, 0, 0.04, 0.09, 1.15, charcoal),
    cube(2.09, 0.526, 0, 0.011, 0.108, 0.462, 0xe2e4e1),
  ]
  for (const s of [-1, 1]) {
    f.push(
      ...(estate
        ? [
            cube(-1.05, 1.19, s * 0.749, 0.079, 0.421, 0.045, charcoal),
            cube(-0.63, 1.481, s * 0.468, 1.765, 0.038, 0.053, charcoal),
          ]
        : []),
      cube(0.012, 0.589, s * 0.894, 0.014, 0.62, 0.009, charcoal),
      cube(-0.97, 0.58, s * 0.89, 0.013, 0.63, 0.012, charcoal),
      cube(0.936, 0.55, s * 0.889, 0.014, 0.59, 0.013, charcoal),
      cube(0.03, 0.356, s * 0.901, 1.89, 0.025, 0.022, alloy),
      cube(-0.36, 1.456, s * 0.49, 1.08, 0.038, 0.061, alloy),
      cube(-0.026, 0.247, 0.867 * s, 2.16, 0.065, 0.019, charcoal),
      cube(0, 0, 0, 0.068, 0.495, 0.033, charcoal)
        .rotateX(-s * 0.354)
        .translate(-0.148, 1.206, s * 0.732),
      cube(-0.155, 0.93, 0.873 * s, 2.051, 0.023, 0.021, alloy, -0.033),
      cube(-0.472, 0.827, 0.889 * s, 0.202, 0.038, 0.027, alloy),
      cube(0.13, 0.812, 0.891 * s, 0.2, 0.036, 0.027, alloy),
      tint(
        new T.SphereGeometry(0.092, 10, 6).scale(1.071, 0.7, 1.52).translate(0.677, 1, s * 0.93),
        charcoal,
      ),
    )
    for (const x of [-1.324, 1.319]) {
      f.push(
        tint(
          new T.CylinderGeometry(0.373, 0.373, 0.062, 20)
            .rotateX(Math.PI / 2)
            .translate(x, 0.325, 0.886 * s),
          0x13161b,
        ),
      )
    }
  }
  return combine(f)
}
function wheel() {
  const parts = [tint(new T.CylinderGeometry(0.325, 0.325, 0.216, 22).rotateX(Math.PI / 2), 0x202123)]
  for (const s of [-1, 1]) {
    parts.push(
      tint(
        new T.CylinderGeometry(0.213, 0.224, 0.015, 18)
          .rotateX(Math.PI / 2)
          .translate(0, 0, 0.112 * s),
        0x595f64,
      ),
    )
    for (let i = 0; i < 4; i++)
      parts.push(cube(0, 0, 0.122 * s, 0.05, 0.418, 0.012, alloy, (i * Math.PI) / 4))
  }
  return combine(parts)
}
function lenses() {
  const parts: T.BufferGeometry[] = []
  for (const s of [-1, 1]) {
    parts.push(
      tint(
        new RoundedBoxGeometry(0.175, 0.087, 0.4, 1, 0.035)
          .rotateY(s * 0.43)
          .translate(1.978, 0.656, 0.59 * s),
        0xffeed1,
      ),
    )
    parts.push(
      tint(
        new RoundedBoxGeometry(0.151, 0.09, 0.392, 1, 0.034)
          .rotateY(-s * 0.43)
          .translate(-2.021, 0.742, 0.557 * s),
        0xea2815,
      ),
    )
  }
  return combine(parts)
}

export function motorPool(group: T.Group, occlusion: T.Material) {
  const stream = new Traffic()
  const fleet = [...stream.cars, ...parking.map((p) => ({ ...p, dir: 1, distance: 0 }))]
  function batch(geo: T.BufferGeometry, mat: T.Material, n = fleet.length) {
    const mesh = new T.InstancedMesh(geo, mat, n)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    // Moving instances stay in this finite street strip. Avoid testing the
    // bounding sphere of their initial positions after they have moved.
    mesh.frustumCulled = false // instance bounds below include cast shadows
    mesh.receiveShadow = mat !== occlusion
    mesh.name = 'Strada Teilor · automobile'
    group.add(mesh)
    return mesh
  }
  const body = batch(chassis(), new T.MeshStandardMaterial({ roughness: 0.325, metalness: 0.31 }))
  const wagon = batch(chassis(true), body.material as T.Material)
  wagon.castShadow = body.castShadow = true
  const trimMat = new T.MeshStandardMaterial({ roughness: 0.37, metalness: 0.24, vertexColors: true })
  const ends = batch(trim(), trimMat),
    wagonTrim = batch(trim(true), trimMat)
  const tires = batch(
    wheel(),
    new T.MeshStandardMaterial({ roughness: 0.65, metalness: 0.15, vertexColors: true }),
    fleet.length * 4,
  )
  const bulbs = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  const lights = batch(lenses(), bulbs)
  const contact = batch(new T.PlaneGeometry(6.05, 3.3).rotateX(-Math.PI / 2), occlusion)
  const palette = [
    0xcd5836, 0x165b63, 0xebe3cf, 0x363d4f, 0x8e232a, 0xbac6bc, 0x355b79, 0x454f50, 0xb78c4d,
    0xe0ddd2,
  ].map((c) => new T.Color(c))
  const m = new T.Matrix4(),
    wheelPose = new T.Matrix4(),
    shade = new T.Matrix4()
  const delivery=new T.Color(0xeaa346),steer=new T.Matrix4()
  const bounds = new T.Sphere(new T.Vector3(), 4.9)
  return (seconds: number, people: readonly RoadUser[], night: number, view?: T.Frustum, driver?:RoadTest) => {
    stream.update(seconds, people)
    bulbs.color.setScalar(0.68 + night * 0.98)
    let visible = 0,
      wagons = 0
    for (let i = 0; i < fleet.length; i++) {
      const parked=i>=stream.cars.length
      const j=i-stream.cars.length
      if(driver?.active&&!parked)continue
      if(driver&&parked&&(j===bays[1]||j===bays[2]))continue
      const mine=!!driver&&j===bays[0]
      const car=mine?driver!:fleet[i]
      bounds.center.set(car.x, 0.75, car.z)
      if (view && !view.intersectsSphere(bounds)) continue
      const pavement = mine ? -.045*Math.min(1,Math.max(0,(14.22-car.z)*3)) : parked ? 0 : -0.045
      m.makeRotationY(mine?-driver!.yaw:fleet[i].dir<0?Math.PI:0)
        .scale(mine?scale[2]:scale[i])
        .setPosition(car.x, pavement, car.z)
      const estate = i % 3 === 0,
        shell = estate ? wagon : body,
        trimBatch = estate ? wagonTrim : ends
      const index = estate ? wagons++ : visible - wagons
      shell.setColorAt(index, mine?delivery:palette[i % palette.length])
      shell.setMatrixAt(index, m)
      trimBatch.setMatrixAt(index, m)
      lights.setMatrixAt(visible, m)
      shade.makeTranslation(car.x, pavement + 0.009, car.z)
      contact.setMatrixAt(visible, shade)
      for (let j = 0; j < 4; j++) {
        wheelPose
          .makeRotationZ(-car.distance / 0.325)
          .premultiply(steer.makeRotationY(mine&&j>=2?-driver!.steering:0)).setPosition(j < 2 ? -1.324 : 1.319, 0.326, j % 2 ? 0.876 : -0.876)
        tires.setMatrixAt(visible * 4 + j, wheelPose.premultiply(m))
      }
      visible++
    }
    for (const mesh of [tires, lights, contact]) {
      mesh.count = visible * (mesh === tires ? 4 : 1)
      mesh.instanceMatrix.needsUpdate = true
    }
    for (const mesh of [body, ends, wagon, wagonTrim]) {
      mesh.count = mesh === body || mesh === ends ? visible - wagons : wagons
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
}
const scale = Array.from(
  { length: 16 },
  (_, i) =>
    new T.Vector3(
      i % 3 === 1 ? 0.92 : 1,
      i % 3 === 0 ? 1.17 : i % 3 === 1 ? 0.92 : 1,
      i % 3 === 0 ? 1.03 : 1,
    ),
)
