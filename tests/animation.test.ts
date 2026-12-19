import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, SkinnedMesh, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

async function human() {
  const bytes = await readFile(new URL('../public/v3/human.glb', import.meta.url))
  return new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  )
}

test('V3 · fiecare vârf al personajului are ponderi normalizate și oase valide', async () => {
  const { scene } = await human()
  let vertexCount = 0
  scene.traverse((mesh) => {
    if (!(mesh instanceof SkinnedMesh)) return
    const { position, skinIndex, skinWeight } = mesh.geometry.attributes
    assert.equal(skinIndex.count, position.count)
    assert.equal(skinWeight.count, position.count)
    assert.equal(skinWeight.itemSize, 4)
    assert.equal(mesh.skeleton.bones.length, 16)
    for (let vertex = 0; vertex < position.count; vertex++) {
      let total = 0
      for (let slot = 0; slot < 4; slot++) {
        const weight = skinWeight.getComponent(vertex, slot)
        const joint = skinIndex.getComponent(vertex, slot)
        assert.ok(weight >= 0 && weight <= 1)
        assert.ok(Number.isInteger(joint) && mesh.skeleton.bones[joint])
        total += weight
      }
      assert.ok(Math.abs(total - 1) < 1e-4)
      vertexCount++
    }
  })
  assert.ok(vertexCount > 0)
})

test('V3 · cele șapte animații GLB deplasează efectiv mâna sau piciorul în Three.js', async () => {
  const { scene, animations } = await human()
  assert.deepEqual(animations.map((c) => c.name).sort(), [
    'bake',
    'idle',
    'mix',
    'run',
    'serve',
    'turn',
    'walk',
  ])
  const mixer = new AnimationMixer(scene)
  for (const clip of animations) {
    assert.ok(clip.validate() && clip.duration > 0)
    const limb = ['walk', 'run', 'turn'].includes(clip.name) ? 'FootL' : 'HandR'
    const bone = scene.getObjectByName(limb)
    assert.ok(bone)
    mixer.clipAction(clip).play()
    mixer.setTime(0)
    const start = bone.getWorldPosition(new Vector3())
    let displacement = 0
    for (let i = 1; i < 12; i++) {
      mixer.setTime((clip.duration * i) / 12)
      displacement = Math.max(displacement, bone.getWorldPosition(new Vector3()).distanceTo(start))
    }
    assert.ok(displacement > (clip.name === 'idle' ? 0.01 : 0.05), clip.name)
    mixer.stopAllAction()
  }
})
