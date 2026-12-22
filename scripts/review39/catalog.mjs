// Cover every style per plan at all standard tiers, including equal-budget packages.
import assert from 'node:assert/strict'
import { stream } from '../../src/rules/construction.ts'
import { enemyPlans, enemyPlan, generateEnemy } from '../../src/rules/enemy.ts'
import { enemyFlaws } from '../../src/rules/variedWeaknesses.ts'
import { hasDamagePlan, checkDistinctChoices } from '../../src/rules/buildPolicy.ts'
import { funding } from '../../src/rules/packages.ts'
import { budget, enemyPackages } from '../../src/rules/creation.ts'
import { quote } from '../../src/rules/library.ts'
import { members } from '../../src/rules/combat.ts'
import { increase } from '../../src/rules/flaws.ts'
import { refresh } from '../../src/rules/runtime.ts'
const r = stream(390317),
  pairs = new Map()
for (let i = 0; i < 5000 && pairs.size < enemyPlans.length * 3; i++) {
  const seed = r.draw(2 ** 32),
    role = enemyPlan(seed)
  const kit = generateEnemy(seed).skills.filter((t) => t.fn !== 'Flaw')
  const { style } = enemyFlaws(seed, 'Basic Foe', role, kit)
  pairs.set(role + ' ' + style, { role, seed, style })
}
assert.equal(pairs.size, 192)
for (const { role, seed, style } of pairs.values())
  for (const tier of enemyPackages) {
    const b = generateEnemy(seed, tier, undefined, false, true)
    const kit = b.skills.filter((t) => t.fn !== 'Flaw')
    const fs = b.skills.filter((t) => t.fn === 'Flaw')
    const expected = enemyFlaws(seed, tier, role, kit)
    assert.equal(style, expected.style)
    assert.deepEqual(fs, expected.flaws)
    checkDistinctChoices(b)
    const { left } = funding(tier, b)
    assert.equal(left.earned + left.general, 0)
    assert.equal(
      fs.reduce((s, t) => s + t.points, 0),
      budget(tier).flaws
    )
    assert(hasDamagePlan(b, 'enemy'))
    const owner = members('enemy0', b, false)[0]
    const seen = new Set()
    for (const f of fs) {
      assert.equal(
        f.points,
        f.bindings.reduce((p, t) => p + quote(t), 5 * f.magnitude)
      )
      assert(!seen.has(f.labels.at(-1)))
      seen.add(f.labels.at(-1))
      const t = f.bindings.find((t) => t.id.startsWith('flaw.n-'))
      if (t) {
        assert.equal(f.magnitude, 5)
        const kind = t.id.endsWith('damage') ? 'Damage' : 'Bane'
        assert.equal(increase(f.bindings, { type: 'receive', success: true, kind, labels: [] }), t.n)
        assert.equal(increase(f.bindings, { type: 'receive', success: false, kind, labels: [] }), 0)
      }
      if (f.labels.some((l) => l === 'If Wounded' || l.startsWith('Over '))) {
        owner.damage = 0
        refresh(owner)
        assert(owner.conditions.find((c) => c.origin === f.name)?.inactive)
        owner.damage = Math.ceil(owner.threshold / 2)
        refresh(owner)
        assert(!owner.conditions.find((c) => c.origin === f.name)?.inactive)
      }
    }
    console.log(
      JSON.stringify({
        tier,
        role,
        style,
        seed,
        flaws: fs.map((p) => [p.name, p.points, p.magnitude, ...p.labels.slice(1)]),
      })
    )
  }
