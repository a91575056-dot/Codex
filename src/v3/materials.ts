import {
  BufferAttribute,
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
    map.anisotropy = 2
    if (surface === 'tile') {
      // The scan spans five square tiles. Recover the 1 m grout grid from the
      // two procedural UV scales used for the bakery's separate stone albedo.
      const rv = 1 / (5 * 0.84)
      map.repeat.set(1 / (5 * 0.77), rv)
      map.offset.y = -rv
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
export async function dressInterior(root: Object3D): Promise<void> {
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
  let ao: DataTexture | undefined
  root.updateMatrixWorld(true)
  root.traverse((mesh) => {
    if (!(mesh instanceof Mesh) || !mesh.geometry.hasAttribute('uv')) return
    const floor = /floor/i.test(mesh.name) || /floor/i.test(mesh.parent?.name ?? '')
    if (floor) floorUV(mesh)
    const apply = (base: Material) => {
      if (!(base instanceof MeshStandardMaterial) || !/^(oak|stone)\b/i.test(base.name)) return base
      const kind = /^oak/i.test(base.name) ? 'walnut' : floor ? 'tile' : 'plaster'
      const textures = maps.get(kind)
      if (!textures) return base
      const tangents = mesh.geometry.hasAttribute('tangent')
      const key = base.uuid + kind + tangents
      const cached = instances.get(key)
      if (cached) return cached
      const mat = base.clone()
      const scale = { walnut: 1.9, plaster: 1.75, tile: 1.2 }[kind]
      mat.normalMap = textures.normal
      mat.normalScale.set(scale, tangents ? scale : -scale)
      mat.roughnessMap = textures.arm
      mat.roughness = { walnut: 0.74, plaster: 0.98, tile: 0.86 }[kind]
      mat.aoMap = kind === 'tile' ? (ao ??= floorOcclusion()) : textures.arm
      mat.aoMapIntensity = kind === 'tile' ? 0.97 : 0.8
      instances.set(key, mat)
      return mat
    }
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(apply) : apply(mesh.material)
  })
}
