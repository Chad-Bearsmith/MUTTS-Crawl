// Test-only what-if. Replay the campaign in a separate Node process.
// No in-game hooks or modified files. This policy never buys, accepts
// gifts or starts with equipment, so all sold objects are treasure.
import { registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const both = process.argv.includes('--durable')
assert(process.argv.includes('--campaign'))
const targets = new Map([
  [
    new URL('../../src/journey/goods.ts', import.meta.url).href,
    ['value / 4', 'value / 5', 'price(part.points) *', 'part.points *'],
  ],
  ...(both
    ? [
        [
          new URL('../../src/rules/combat.ts', import.meta.url).href,
          [
            "['Action', 'Reaction'].includes(i.purchase.fn)",
            "['Action', 'Reaction'].includes(i.purchase.fn) && !i.purchase.labels.includes('Transferable') && !i.purchase.bindings.some(t=>['reward.uses','reward-restriction.no-reset'].includes(t.id))",
          ],
        ],
      ]
    : []),
])
registerHooks({
  load(url, context, load) {
    if (!targets.has(url)) return load(url, context)
    const changes = targets.get(url)
    let source = readFileSync(new URL(url), 'utf8')
    for (let n = 0; n < changes.length; n += 2) {
      assert.equal(source.split(changes[n]).length, 2)
      source = source.replace(changes[n], changes[n + 1])
    }
    targets.delete(url)
    return { shortCircuit: true, format: 'module-typescript', source }
  },
})
await import('./routes.mjs')
assert.equal(targets.size, 0)
