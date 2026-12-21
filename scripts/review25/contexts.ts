// Supplement the starter sample with applicable higher-BP and specialist
// recipients. Only the initial purchases are fixtures. Every addition must
// actually be drawn by the generator and confirmed by the normal command.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { journey } from '../../src/journey/journey.ts'
import { item } from '../../src/journey/goods.ts'
import { compile, type Purchase } from '../../src/rules/construction.ts'
import { party, stepParty } from '../../src/rules/party.ts'
import { type Binding } from '../../src/rules/library.ts'
import { labelOf } from '../../src/rules/bindings.ts'
const b = journey(171, 0).party.build
function buy(name: string, ...tags: (string | Binding)[]): Purchase {
  return compile(
    name,
    200,
    tags.map((t) => (typeof t === 'string' ? { id: t } : t))
  )
}
const mark = { id: 'bane.z-bane', z: 'Salt Mark' }
b.skills.push(
  buy('Ring Out', 'function.action', 'effect.attack', 'damage.cold', mark, 'range.same-zone'),
  buy(
    'Salt Crack',
    'function.action',
    'effect.attack',
    'damage.cold',
    { id: 'restriction.if-target-x', x: mark },
    'range.same-zone'
  ),
  buy(
    'Hot Ember',
    'function.action',
    'effect.attack',
    'damage.fire',
    { id: 'unique.explosive-n', n: 1 },
    'range.any'
  ),
  buy(
    'Cross Current',
    'function.reaction',
    'trigger.on-attack',
    'trigger.on-move',
    'effect.move',
    'range.same-zone'
  ),
  buy('Deep Reach', 'function.reaction', 'trigger.on-attack', 'effect.move', 'range.distance-1'),
  buy('Wake', 'function.passive', 'unique.activated', 'boon.regenerate')
)
const found: Record<string, { name: string; seed: number; choice: number; example: string }> = {}
function search(name: string, ids: string[], ...body: (string | Binding)[]) {
  const p = structuredClone(b)
  if (name === 'Crest')
    p.skills[p.skills.findIndex((q) => q.name === 'Crest')] = buy(
      'Crest',
      'function.independent',
      ...body
    )
  const skill = name === 'Sea Wall' ? { name, independent: 'Crest' } : { name }
  const base = stepParty(
    {
      ...party(p, 0, 10000),
      live: true,
      expandedTags: true,
      mandatoryTags: process.argv.includes('--single') ? undefined : true,
    },
    { type: 'training', train: [skill] }
  )
  for (let seed = 0; seed < 512 && ids.some((id) => !found[id]); seed++) {
    const m = stepParty({ ...base, rng: seed }, { type: 'improve', skill })
    const { choices, exchanges } = m.pending!
    for (const [add, tag] of choices.entries()) {
      if (found[tag.id] || !ids.includes(tag.id)) continue
      const n = stepParty(m, { type: 'upgrade', add, remove: exchanges?.[add] ?? undefined })
      assert(item(n, skill).labels.includes(labelOf(tag)))
      found[tag.id] = { name, seed, choice: add, example: labelOf(tag) }
    }
  }
  assert.deepEqual(
    ids.filter((id) => !found[id]),
    [],
    name
  )
}
search(
  'Crest',
  [
    'independent.detached',
    'independent.anchored',
    'independent.stationary',
    'independent.self-directed',
  ],
  { id: 'independent.autonomous-n', n: 1 }
)
search(
  'Crest',
  ['independent.autonomous-n', 'independent.revive', 'independent.x-summon'],
  'independent.reset',
  'independent.summon'
)
search('Wake', ['restriction.x-activation', 'restriction.if-defeated', 'restriction.if-not-defeated'])
search('Cross Current', [
  'opposition.defend',
  'opposition.oppose',
  'unique.dynamic',
  'unique.target-self',
  'restriction.if-targeted',
  'restriction.if-not-targeted',
  'restriction.reactive',
  'restriction.self-active',
  'restriction.source-only',
  'restriction.recipient-only',
  'restriction.if-success',
  'restriction.if-failure',
  'range.self-only',
])
search('Deep Reach', ['range.self'])
search('Hot Ember', ['restriction.self-destructive', 'bane.z-bane'])
search('Tend Crest', [
  'restriction.if-target-defeated',
  'restriction.if-target-not-defeated',
  'restriction.others',
])
search('Shell Guard', ['unique.innate'])
search('Sea Wall', ['unique.interpose'])
console.log(found)
if (process.argv[2] && process.argv[2] !== '--single')
  writeFileSync(process.argv[2], JSON.stringify(found, null, 2))
