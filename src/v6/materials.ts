import {
  BufferAttribute,
  Color,
  LinearMipmapLinearFilter,
  DataTexture,
  LinearFilter,
  Mesh,
  MeshStandardMaterial,
  RedFormat,
  RepeatWrapping,
  TextureLoader,
  Vector3,
  type Material,
  type Object3D,
  type Texture,
} from 'three'
import { shopBounds } from './nav'

type Surface = 'tile' | 'walnut' | 'plaster'
const loader = new TextureLoader()

async function detail(surface: Surface) {
  const load = async (kind: 'nor_gl' | 'arm') => {
    const map = await loader.loadAsync('/surfaces/' + surface + '.' + kind + '.jpg')
    // Non-colour data on glTF UVs. Do not apply sRGB conversion to normals or ARM.
    map.wrapS = map.wrapT = RepeatWrapping
    map.flipY = false
    map.anisotropy = 6
    map.minFilter = LinearMipmapLinearFilter
    if (surface === 'tile') {
      // The granite scan spans 5 m. Baked artwork occupies exactly 10 x 8 m.
      map.repeat.set(2, 8 / 5)
    }
    return map
  }
  const [normal, arm] = await Promise.all([load('nor_gl'), load('arm')])
  return { normal, arm }
}

/** Static approximation to occluded sky at floor level. Use the exact furniture
 * footprints used by navigation. Two length scales describe the soft ambient
 * penumbra and the much tighter darkening under the cabinet edges.
 * One 50 KiB channel, generated once. No depth buffer or full-screen pass. */
function floorOcclusion() {
  const w = 250,
    h = 200
  const values = new Uint8Array(w * h)
  for (let row = 0; row < h; row++) {
    const z = 8 * ((row + 0.5) / h - 0.5)
    for (let col = 0; col < w; col++) {
      const x = 10 * ((col + 0.5) / w - 0.5)
      let visibility = 1
      for (const box of shopBounds) {
        const dx = Math.max(0, Math.abs(x - box.x) - box.w * 0.5)
        const dz = Math.max(0, Math.abs(z - box.z) - box.d * 0.5)
        const d2 = dx * dx + dz * dz
        if (d2 < 2) {
          visibility *= 1 - 0.33 * Math.exp(-d2 * 8) - 0.39 * Math.exp(-d2 * 160)
        }
      }
      values[row * w + col] = Math.round(255 * visibility)
    }
  }
  const ao = new DataTexture(values, w, h, RedFormat)
  ao.magFilter = ao.minFilter = LinearFilter
  ao.channel = 1
  ao.needsUpdate = true
  return ao
}

function floorUV(mesh: Mesh) {
  const points = mesh.geometry.getAttribute('position')
  const uv = new Float32Array(points.count * 2)
  const p = new Vector3()
  for (let i = 0; i < points.count; i++) {
    p.fromBufferAttribute(points, i).applyMatrix4(mesh.matrixWorld)
    uv[2 * i] = p.x / 10 + 0.5
    uv[2 * i + 1] = p.z / 8 + 0.5
  }
  mesh.geometry.setAttribute('uv1', new BufferAttribute(uv, 2))
}

/** Run once on the GLB in bakery coordinates. Keep the original Blender
 * vertex colours, albedo, emissive and glass materials. If a detail map is
 * unavailable, its group continues to use the embedded fallback material. */
export async function dressInterior(root: Object3D) {
  const maps = new Map<Surface, { normal: Texture; arm: Texture }>()
  const kinds: Surface[] = ['tile', 'walnut', 'plaster']
  await Promise.all(
    kinds.map(async (kind) => {
      try {
        maps.set(kind, await detail(kind))
      } catch {
        console.warn('Detalii de material indisponibile:', kind)
      }
    }),
  )
  const instances = new Map<string, MeshStandardMaterial>()
  const windows = new Set<MeshStandardMaterial>()
  const accents = new Set<MeshStandardMaterial>()
  const lamps = new Set<MeshStandardMaterial>()
  const embers = new Set<MeshStandardMaterial>()
  let ao: DataTexture | undefined
  root.updateMatrixWorld(true)
  root.traverse((mesh) => {
    if (!(mesh instanceof Mesh) || !mesh.geometry.hasAttribute('uv')) return
    const floor = /floor/i.test(mesh.name) || /floor/i.test(mesh.parent?.name ?? '')
    if (floor) floorUV(mesh)
    const apply = (base: Material) => {
      if (!(base instanceof MeshStandardMaterial)) return base
      if (base.map) {
        base.map.anisotropy = 6
        base.map.generateMipmaps = true
        base.map.minFilter = LinearMipmapLinearFilter
      }
      switch (base.name) {
        case 'lacquer':
          accents.add(base)
          base.roughness = 0.49
          break
        case 'glazing':
          base.depthWrite = false
          base.roughness = 0.17
          base.opacity = 0.16
          base.envMapIntensity = 1.15
          base.forceSinglePass = true
          break
        case 'sky':
          base.emissiveMap = base.map
          base.emissive.set(0xf9e9cd)
          windows.add(base)
          break
        case 'filament':
          lamps.add(base)
          break
        case 'hearth':
          embers.add(base)
          break
        case 'crust':
          base.roughness = 0.84
          break
        case 'labels':
          base.roughness = 0.89
          break
      }
      if (!/^(oak|stone|mosaic)\b/i.test(base.name)) return base
      const kind = base.name === 'oak' ? 'walnut' : base.name === 'mosaic' ? 'tile' : 'plaster'
      const textures = maps.get(kind)
      if (!textures) return base
      const tangents = mesh.geometry.hasAttribute('tangent')
      const key = base.uuid + kind + tangents
      const cached = instances.get(key)
      if (cached) return cached
      const mat = base.clone()
      const scale = { walnut: 1.45, plaster: 1.05, tile: 0.72 }[kind]
      mat.normalMap = textures.normal
      mat.normalScale.set(scale, tangents ? scale : -scale)
      mat.roughnessMap = textures.arm
      mat.roughness = { walnut: 0.82, plaster: 0.98, tile: 0.87 }[kind]
      mat.aoMap = kind === 'tile' ? (ao ??= floorOcclusion()) : textures.arm
      mat.aoMapIntensity = kind === 'tile' ? 0.97 : 0.8
      instances.set(key, mat)
      return mat
    }
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(apply) : apply(mesh.material)
  })

  const daylight = new Color(0xfff8ea),
    dusk = new Color(0x516587)
  const color = new Color()
  let previousAccent = -1,
    previousNight = -1
  function update(night: number, accent = 0x173c33) {
    if (previousAccent !== accent) {
      for (const m of accents) m.color.setHex(accent)
      previousAccent = accent
    }
    const k = Math.min(1, Math.max(0, night))
    if (Math.abs(k - previousNight) < 0.001) return
    previousNight = k
    color.copy(daylight).lerp(dusk, k)
    for (const m of windows) {
      m.color.copy(color)
      m.emissive.copy(color)
      m.emissiveIntensity = 0.32 - 0.18 * k
    }
    for (const m of lamps) m.emissiveIntensity = 1.2 + 2.75 * k
    for (const m of embers) m.emissiveIntensity = 0.74 - 0.26 * k
  }
  update(0)
  return { update }
}
