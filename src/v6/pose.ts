import {
  Color,
  type BufferGeometry,
  type MeshStandardMaterial,
  type Object3D,
  type SkinnedMesh,
} from 'three'

// Variants share one armature. A garment is selected before its geometry is merged.
// Coat, jaw and hairstyle are independent of complexion.
const wardrobe = [
  // Skin, hair, top, trousers, apron, height, width, waist, jaw, grooming and accessories
  ['bb7956', '35221d', 'fff0d5', '344053', '214c43', 1.021, 1.0, 1.03, 1.08, 'Locks Beard Watch'],
  ['db9870', '6f3722', 'e8d3b9', '2c3c4e', '954326', 0.966, 0.92, 0.88, 0.82, 'Bun'],
  ['885036', '231511', 'e6eff2', '394450', '3b5264', 1.046, 0.98, 1, 0.97, 'Curls Watch'],
  ['edb097', '683c35', '974533', '3f4451', '', 0.954, 0.94, 0.92, 0.85, 'Bob Canvas'],
  ['6c3d29', '271e1c', '4d747d', '46332c', '', 1.064, 1.09, 1.15, 1.1, 'Curls Jersey Beard'],
  ['be794e', '302225', 'da9441', '243b4a', '', 0.985, 0.944, 0.9, 0.96, 'Bun Scarf Jersey'],
  ['daa17b', 'aea594', '6c5955', '273348', '', 0.99, 1.044, 1.25, 1.04, 'Frames Beard Watch'],
  ['8b553d', '21181e', '6a4f72', '937461', '', 1.024, 0.934, 0.95, 0.9, 'Curls Frames'],
  ['e3a780', '413224', '466548', '573c34', '', 1.06, 1.032, 0.98, 1.12, 'Locks Canvas Jersey'],
  ['a76848', '30221c', 'f2eadc', '1f2f3d', '884325', 0.996, 0.955, 1.08, 0.97, 'Bob Frames Watch'],
] as const
// The studio cast uses visibly different shapes and aprons, not palette swaps.
const studioCast = [
  ['b67f61', '302219', 'ded3bd', '35382e', '364c3b', 1.055, 0.99, 0.97, 0.98, 'Locks'],
  ['bd8968', '33291f', 'b4a78d', '2b3230', '3d4a58', 0.933, 0.98, 1.18, 0.88, 'Bun'],
  ['ce9e7e', '432b23', 'a06150', '2c302b', 'c1aa86', 1.034, 0.86, 0.91, 0.83, 'Bob'],
  ['b5896e', '77716c', '454947', '60564b', '', 1.003, 1.05, 1.15, 1.13, 'Beard Frames Scarf'],
  ['a66b4d', '2c211a', '646b58', '403b39', '', 0.971, 0.96, 0.99, 0.92, 'Curls'],
  ['dcab8a', '734736', '6c5146', '313b3e', '', 1.04, 0.91, 0.94, 1.0, 'Locks'],
  ['79523f', '211914', 'c6bd9e', '444e47', '', 0.957, 1.04, 1.05, 0.97, 'Bun'],
] as const
const wardrobeFor = (id: number) =>
  id >= 40 && id < 47 ? studioCast[id - 40] : wardrobe[indexOf(id)]
const indexOf = (i: number) =>
  i >= 10 && i < 34
    ? [0, 1, 2, 3, 6, 7][Math.floor((i - 10) / 4)]
    : i >= 0 && i < wardrobe.length
      ? i
      : 3 + Math.abs(i % 6)
const cache = new WeakMap<MeshStandardMaterial, Map<string, MeshStandardMaterial>>()
const accessories = [
  'Bun',
  'Locks',
  'Curls',
  'Bob',
  'Frames',
  'Beard',
  'Scarf',
  'Jersey',
  'Canvas',
  'Watch',
]
export function styleHuman(root: Object3D, variant: number) {
  const [Skin, Hair, Shirt, Pants, originalBib, h, w, , , picks] = wardrobeFor(variant)
  const Bib =
    variant >= 10 && variant < 34
      ? ['214c43', '95432e', '253c60', '543125'][(variant - 10) % 4]
      : originalBib
  const worn = picks.split(' ')
  const palette: Record<string, string> = {
    Skin,
    Hair,
    Shirt,
    Pants,
    Bib,
    Bun: Hair,
    Beard: Hair,
    Locks: Hair,
    Curls: Hair,
    ...(variant >= 40 && variant <= 46
      ? { Strap: Bib || Shirt, Scarf: variant === 43 ? '686a5e' : Shirt }
      : {}),
    Bob: Hair,
    Jersey: Shirt,
    Leather: worn.includes('Jersey') ? 'dad5bf' : variant % 2 ? '4a3228' : '633e2a',
    Lips: new Color('#' + Skin).multiply(new Color(0.78, 0.48, 0.62)).getHexString(),
  }
  root.scale.set(w, h, w)
  root.traverse((o) => {
    const m = o as SkinnedMesh
    if (!m.isSkinnedMesh) return
    const base = m.material as MeshStandardMaterial
    const tag = base.name
    m.visible = accessories.includes(tag)
      ? worn.includes(tag)
      : ['Strap', 'Bib', 'Foil'].includes(tag)
        ? !!Bib
        : !(tag === 'Shirt' && worn.includes('Jersey'))
    if (!m.visible) return
    const paint = palette[tag]
    if (paint) {
      let options = cache.get(base)
      if (!options) cache.set(base, (options = new Map()))
      let dye = options.get(paint)
      if (!dye) {
        dye = base.clone()
        dye.color.set('#' + paint)
        options.set(paint, dye)
      }
      m.material = dye
    }
    m.castShadow = m.receiveShadow = true
  })
}

// Operates on the variant's copy in bind space, never on the source GLB.
// Transform the entire group of face landmarks together with the skin.
export function tailor(
  geo: BufferGeometry,
  variant: number,
  tag: string,
  color: Color,
): Float32Array {
  const [, , , , , , , waist, jaw] = wardrobeFor(variant)
  const p = geo.getAttribute('position')
  const result = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const face = y > 1.5 && Math.abs(x) < 0.116 && tag !== 'Scarf'
    // The two studio workers wear aprons of different lengths. Preserve the existing skin weights.
    if (variant >= 40 && variant <= 42 && (tag === 'Bib' || tag === 'Strap') && y < 1.1) {
      const hem = variant === 42 ? 0.67 : variant === 41 ? 1.22 : 1.09
      p.setY(i, 1.1 - (1.1 - y) * hem)
    }
    if (face) {
      const chin = Math.max(0, 1 - Math.abs(y - 1.558) / 0.113)
      const brow = Math.max(0, 1 - Math.abs(y - 1.652) / 0.07)
      p.setXYZ(i, x * (1 + (jaw - 1) * (chin + 0.27 * brow)), y, z * (1 + (jaw - 1) * 0.23 * chin))
    } else if (y > 0.82 && y < 1.495) {
      const influence = Math.max(0, 1 - Math.abs(y - 1.126) / 0.34)
      const core = Math.min(1, Math.max(0, (0.24 - Math.abs(x)) / 0.065))
      const shift = (waist - 1) * influence
      p.setXYZ(i, x * (1 + 0.68 * shift), y, z * (1 + shift * core))
    }
    // Gentle occlusion under the jaw, at sleeve hems and knee creases.
    let shade = 1
    if (tag === 'Skin') {
      if (y > 1.44 && y < 1.572) shade = 0.72 + 0.28 * Math.min(1, Math.max(0, (y - 1.505) / 0.061))
      if (y > 1.05 && y < 1.24) shade *= 0.94
    } else if (tag === 'Pants')
      shade =
        0.96 -
        0.2 * Math.exp(-Math.pow((y - 0.504) / 0.024, 2)) -
        0.25 * Math.exp(-Math.pow((y - 0.132) / 0.018, 2))
    else if (['Hair', 'Curls', 'Bob', 'Locks', 'Bun'].includes(tag))
      shade = 0.8 + 0.28 * Math.sin(x * 225 + y * 61 + z * 29)
    else if (tag === 'Shirt' || tag === 'Jersey' || tag === 'Bib') {
      shade = 0.93 + 0.042 * Math.sin(x * 55 + y * 21 + z * 41)
      if (y < 1.12 && y > 0.975) shade -= 0.07
    }
    result[i * 3] = color.r * shade
    result[i * 3 + 1] = color.g * shade
    result[i * 3 + 2] = color.b * shade
  }
  geo.computeVertexNormals()
  return result
}
