import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  AnimationMixer,
  DirectionalLight,
  HemisphereLight,
  MeshStandardMaterial,
  Scene,
  SkinnedMesh,
  Vector3,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { styleHuman } from '../src/v5/pose.ts'
import { Daylight, skyAt } from '../src/v5/living.ts'
import { dayLength } from '../src/v5/business.ts'

const asset = (file: string) => readFile(new URL('../public/v5/' + file, import.meta.url))
async function character() {
  const bytes = await asset('human.glb')
  return new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  )
}

// Read SOF rather than inferring resolution from file size. An export with a
// missing packed Blender texture can produce a perfectly valid white 1×1 JPEG.
function dimensions(bytes: Buffer) {
  assert.equal(bytes.readUInt16BE(0), 0xffd8)
  assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9)
  for (let i = 2; i < bytes.length - 8;) {
    const marker = bytes.readUInt16BE(i)
    if ([0xffc0, 0xffc1, 0xffc2].includes(marker))
      return [bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)]
    if (marker === 0xffda) break
    i += 2 + bytes.readUInt16BE(i + 2)
  }
  assert.fail('Antet JPEG incomplet')
}

test('V5 · texturile din bakery.glb sunt legate de materiale și au rezoluții reale', async () => {
  const bytes = await asset('bakery.glb')
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
  assert.equal(bytes.readUInt32LE(4), 2)
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  const end = 20 + bytes.readUInt32LE(12)
  const gltf = JSON.parse(bytes.toString('utf8', 20, end))
  const found = new Set<string>()
  for (const mesh of gltf.meshes)
    for (const p of mesh.primitives) {
      const mat = gltf.materials[p.material]
      const ref = mat.pbrMetallicRoughness?.baseColorTexture
      if (!ref) continue
      assert.ok(Number.isInteger(p.attributes.TEXCOORD_0))
      const image = gltf.images[gltf.textures[ref.index].source]
      assert.equal(image.name, mat.name)
      if (found.has(image.name)) continue
      found.add(image.name)
      const view = gltf.bufferViews[image.bufferView]
      const start = end + 8 + (view.byteOffset ?? 0)
      const size = dimensions(bytes.subarray(start, start + view.byteLength))
      assert.ok(Math.min(...size) >= 256, image.name + ' ' + size.join('×'))
    }
  assert.deepEqual([...found].sort(), ['crust', 'labels', 'mosaic', 'oak', 'sky', 'stone'])
})

test('V5 · hărțile de relief și material ale interiorului și pavajului sunt disponibile', async () => {
  for (const surface of ['tile', 'plaster', 'walnut']) {
    const pair = await Promise.all(
      ['arm', 'nor_gl'].map(async (kind) =>
        dimensions(await asset('surfaces/' + surface + '.' + kind + '.jpg')),
      ),
    )
    assert.deepEqual(pair[0], pair[1])
    assert.ok(Math.min(...pair[0]) >= 256)
  }
  for (const kind of ['diff', 'nor_gl', 'arm']) {
    const b = await asset('city/' + kind + '.webp')
    assert.equal(b.toString('ascii', 8, 16), 'WEBPVP8 ')
    assert.equal(b.readUInt32LE(4) + 8, b.length)
    assert.ok((b.readUInt16LE(26) & 0x3fff) >= 512 && (b.readUInt16LE(28) & 0x3fff) >= 512)
  }
})

test('V5 · scheletul include ambele prize și fiecare vârf are ponderi normalizate', async () => {
  const { scene } = await character()
  const weighted = new Set<string>()
  scene.traverse((m) => {
    if (!(m instanceof SkinnedMesh)) return
    const { skinIndex, skinWeight, position } = m.geometry.attributes
    const { bones } = m.skeleton
    assert.equal(bones.length, 18)
    assert.equal(position.count, skinIndex.count)
    assert.equal(position.count, skinWeight.count)
    for (let v = 0; v < position.count; v++) {
      let sum = 0
      for (let i = 0; i < 4; i++) {
        const joint = bones[skinIndex.getComponent(v, i)]
        const w = skinWeight.getComponent(v, i)
        assert.ok(joint && w >= 0 && w <= 1)
        if (w > 0) weighted.add(joint.name)
        sum += w
      }
      assert.ok(Math.abs(sum - 1) < 1e-4)
    }
  })
  for (const side of ['R', 'L']) {
    assert.equal(scene.getObjectByName('Grip' + side)?.parent?.name, 'Hand' + side)
    assert.ok(weighted.has('Hand' + side) && weighted.has('Foot' + side))
  }
})

test('V5 · cele zece variante au combinații distincte de piese vizibile', async () => {
  const { scene } = await character()
  const costumes = new Set<string>()
  for (let v = 0; v < 10; v++) {
    const model = clone(scene)
    styleHuman(model, v)
    const parts: string[] = []
    model.traverseVisible((m) => {
      if (m instanceof SkinnedMesh && m.material instanceof MeshStandardMaterial)
        parts.push(m.material.name)
    })
    assert.ok(parts.includes('Skin') && parts.includes('Rubber'))
    assert.equal(parts.includes('Bib'), v < 3 || v === 9)
    costumes.add(parts.sort().join('/'))
  }
  assert.equal(costumes.size, 10)
})

test('V5 · animațiile GLB mișcă membrele și păstrează contactul tălpilor în timpul mersului', async () => {
  const { scene, animations } = await character()
  const shoes = scene.getObjectByName('Rubber')
  assert.ok(shoes instanceof SkinnedMesh)
  const mixer = new AnimationMixer(scene)
  assert.deepEqual(animations.map((a) => a.name).sort(), [
    'bake',
    'cheer',
    'idle',
    'look',
    'mix',
    'run',
    'serve',
    'talk',
    'turn',
    'walk',
  ])
  for (const clip of animations) {
    assert.ok(clip.validate() && clip.duration > 0)
    const name = clip.name
    const bone = scene.getObjectByName(['walk', 'run', 'turn'].includes(name) ? 'FootL' : 'HandR')!
    mixer.clipAction(clip).play()
    mixer.setTime(0)
    const start = bone.getWorldPosition(new Vector3())
    const p = new Vector3()
    let swing = 0,
      contact = 0
    for (let i = 0; i < 24; i++) {
      mixer.setTime((clip.duration * i) / 24)
      scene.updateMatrixWorld()
      swing = Math.max(swing, bone.getWorldPosition(p).distanceTo(start))
      let floor = Infinity
      for (let v = 0; v < shoes.geometry.attributes.position.count; v++)
        floor = Math.min(floor, shoes.localToWorld(shoes.getVertexPosition(v, p)).y)
      assert.ok(floor > -0.02 && floor < 0.08, name + ' ' + floor)
      if (Math.abs(floor) < 0.02) contact++
    }
    assert.ok(swing > 0.025, name)
    // Running includes an airborne phase, walking and stationary actions do not.
    assert.ok(name === 'run' ? contact > 0 && contact < 24 : contact === 24, name)
    mixer.stopAllAction()
  }
})

test('V5 · în ciclul zi-noapte camera umbrei mută un punct fix cu un număr întreg de texeli', () => {
  const scene = new Scene(),
    sun = new DirectionalLight(),
    sky = new HemisphereLight()
  scene.add(sun, sun.target, sky)
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 3, far: 49 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(1536, 1536)
  const cycle = new Daylight(scene, sun, sky)
  assert.equal(skyAt(dayLength * 0.25).night, 0)
  assert.equal(skyAt(dayLength * 0.75).night, 1)
  assert.deepEqual(skyAt(dayLength), skyAt(0))
  const projected = (t: number, focus: Vector3) => {
    cycle.update(t, focus, true)
    scene.updateMatrixWorld()
    sun.shadow.updateMatrices(sun)
    return new Vector3(3, 0, 8).applyMatrix4(sun.shadow.matrix).multiplyScalar(sun.shadow.mapSize.x)
  }
  const origin = projected(0, new Vector3())
  let moved = false
  for (let i = 1; i <= 60; i++) {
    const delta = projected((dayLength * i) / 60, new Vector3(i * 0.15, 0.75, i * 0.27)).sub(origin)
    for (const n of [delta.x, delta.y]) assert.ok(Math.abs(n - Math.round(n)) < 1e-7)
    if (Math.abs(delta.x) > 1) moved = true
  }
  assert.ok(moved)
})

test('V5 · LOD stradal are aceeași legare, aceeași ordine a oaselor și sub 40% din triunghiuri', async () => {
  const hi = await character()
  const bytes = await asset('street.glb')
  const lo = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
    '',
  )
  const parts = (scene: typeof lo.scene) => {
    const elements: SkinnedMesh[] = []
    scene.traverse((n) => {
      if (n instanceof SkinnedMesh) elements.push(n)
    })
    return elements
  }
  const low = parts(lo.scene),
    high = parts(hi.scene)
  const skin = (m: SkinnedMesh) => [
    m.skeleton.bones.map((b) => b.name),
    m.skeleton.boneInverses.map((m) => m.toArray()),
    m.bindMatrix.toArray(),
  ]
  assert.equal(low.length, high.length)
  for (const m of low) assert.deepEqual(skin(m), skin(high[0]))
  const count = (a: SkinnedMesh[]) => a.reduce((n, m) => n + m.geometry.index!.count / 3, 0)
  assert.ok(count(low) < 0.4 * count(high))
})
