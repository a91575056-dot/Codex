// Run the original V3 economics, motion and navigation suites unchanged
// against V4. Only test imports are remapped, only in this process.
import { registerHooks } from 'node:module'
import { strict as assert } from 'node:assert'
const seen = new Set()
const hooks = registerHooks({
  resolve(specifier, context, resolve) {
    if (context.parentURL?.endsWith('.test.ts') && specifier.startsWith('../src/v3/')) {
      seen.add(specifier)
      return resolve(specifier.replace('/v3/', '/v4/'), context)
    }
    return resolve(specifier, context)
  },
})
try {
  for (const suite of ['business', 'nav', 'session']) await import('./' + suite + '.test.ts')
  assert.equal(seen.size, 3)
} finally {
  hooks.deregister()
}
