import type { MeshStandardMaterial, Object3D, SkinnedMesh } from 'three'

// All actors share the base buffer geometries, skeletons are cloned individually.
// Reuse the small palette across a stream of customers.
const wardrobe = [
  // complexion, hair, shirt, denim, apron, height factor, body width, bun, beard
  ['bc7955', '3b291e', 'f6ead2', '344053', '27534f', 1.025, 1.04, false, true],
  ['dda47b', '623621', 'f5e0c8', '253752', '994331', 0.958, 0.875, true, false],
  ['8e5439', '22191a', 'd1dfe1', '384550', '42526d', 1.02, 1.01, false, false],
  ['f4c49f', '7a3e2b', 'b36543', '394862', '', 0.946, 0.93, true, false],
  ['62402f', '271f23', '547683', '2b2c31', '', 1.062, 1.05, false, true],
  ['cb865b', '342925', 'f0b63c', '2d4353', '', 0.978, 0.87, true, false],
  ['d6a985', '9e9088', '62594c', '2c3240', '', 1.01, 1.11, false, true],
  ['9b6248', '2b2222', '6e4a6b', 'bd955e', '', 1.035, 0.96, true, false],
  ['d9a487', '54322a', '54705f', '493534', '', 1.08, 1.08, false, false],
] as const
const cache = new WeakMap<MeshStandardMaterial, Map<string, MeshStandardMaterial>>()

/** Apply once per cloned template. IDs 0–2 are staff, 3+ are visitors. */
export function styleHuman(root: Object3D, variant: number): void {
  const index = variant < 3 ? Math.max(0, variant) : 3 + ((variant - 3) % (wardrobe.length - 3))
  const [Skin, Hair, Shirt, Pants, Bib, h, w, bun, beard] = wardrobe[index]
  const palette: Record<string, string> = { Skin, Hair, Shirt, Pants, Bib, Bun: Hair, Beard: Hair }
  root.scale.set(w, h, w)
  root.traverse((o) => {
    const mesh = o as SkinnedMesh
    if (!mesh.isSkinnedMesh) return
    const base = mesh.material as MeshStandardMaterial
    const tag = base.name
    mesh.visible = !(
      (tag === 'Bun' && !bun) ||
      (tag === 'Beard' && !beard) ||
      (['Strap', 'Bib', 'Foil'].includes(tag) && !Bib)
    )
    if (!mesh.visible) return
    const color = palette[tag]
    if (color) {
      let variants = cache.get(base)
      if (!variants) {
        variants = new Map()
        cache.set(base, variants)
      }
      let paint = variants.get(color)
      if (!paint) {
        paint = base.clone()
        paint.color.set('#' + color)
        variants.set(color, paint)
      }
      mesh.material = paint
    }
    mesh.castShadow = mesh.receiveShadow = true
  })
}
