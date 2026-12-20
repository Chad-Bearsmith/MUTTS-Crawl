// Offline alternatives at unchanged purchase BP. No edited Build is exported.
import assert from 'node:assert/strict'
import { compile } from '../src/rules/construction.ts'
import { checkDistinctChoices } from '../src/rules/buildPolicy.ts'
import { extend } from '../src/rules/build.ts'
import { funding } from '../src/rules/packages.ts'
import { budget } from '../src/rules/creation.ts'
import { parties, run } from './review13.mjs'

function reprice(p, bindings, context = {}) {
  const result = compile(p.name, p.points, bindings, {
    purpose: p.purpose,
    uncredited: p.uncredited,
    context,
  })
  assert(result.total > 0)
  return result
}
export function guard(p, context) {
  if (!p.labels.includes('Defend') || !p.bindings.some((b) => b.id === 'unique.n-free')) return p
  // A second use is worth testing only when it isn't locked by a Cooldown.
  const keep = p.bindings.filter(
    (b) =>
      ![
        'restriction.cooldown-1',
        'restriction.cooldown-2',
        'restriction.over-n-10-wounded',
        'restriction.if-wounded',
      ].includes(b.id)
  )
  const tags = keep.map((b) => (b.id === 'unique.n-free' ? { id: 'unique.innate' } : b))
  // Review 14 designer clarification. Reactive + Self Only already limits this Defend.
  return reprice(p, tags, context)
}
function defensiveSupport(p, kit) {
  if (p.name !== 'Steady Hand') return p
  const opening = kit.some(
    (g) =>
      g.labels.includes('Defend') && !g.bindings.some((b) => b.id === 'restriction.over-n-10-wounded')
  )
  // Existing opening guard gets Support on its own declaration. The other
  // plans get early cover which expires at half wounds, before late Defends.
  const ids = opening
    ? ['trigger.on-defend', 'restriction.self-active', 'effect.support']
    : ['trigger.on-attack', 'restriction.reactive', 'opposition.defend']
  return reprice(p, [
    { id: 'function.reaction' },
    ...ids.map((id) => ({ id })),
    { id: 'unique.n-free', n: 1 },
    { id: 'range.self-only' },
    { id: 'restriction.under-n-10-wounded', n: 5 },
    { id: 'restriction.cooldown-1' },
  ])
}

export function adapt(arm, spec) {
  const variant = structuredClone(spec)
  const { player, enemies, tiers } = variant
  assert.equal(enemies.length, 1)
  const boss = enemies[0].build
  if (arm === 'innate') {
    for (const b of [player, boss]) {
      const context = [...b.universal, ...b.skills, ...b.independent.flatMap((i) => i.skills)].reduce(
        extend,
        {}
      )
      b.skills = b.skills.map((p) => guard(p, context))
    }
  } else {
    assert(['shield', 'reserve'].includes(arm))
    boss.skills = boss.skills.map((p) => defensiveSupport(p, boss.skills))
  }
  for (const b of [player, boss]) checkDistinctChoices(b)
  const { left } = funding(tiers[0], boss)
  assert.equal(left.general + left.earned, 0)
  assert.equal(left.expertise, budget(tiers[0]).expertise)
  return variant
}
if (import.meta.main) {
  const [root, start = '0', stride = '1', arms = 'innate,shield,reserve', each = '3'] =
    process.argv.slice(2)
  const files = parties(root).filter((f) => f.endsWith('-200.gz'))
  assert.equal(files.length, 33)
  for (const arm of arms.split(','))
    run(
      root,
      files.filter((_, i) => i % +stride === +start),
      [arm],
      +each,
      (spec) => adapt(arm, spec)
    )
}
