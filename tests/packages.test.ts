import test from 'node:test'
import assert from 'node:assert/strict'
import { budget, characterPackages, enemyPackages, validateUniversal } from '../src/rules/creation.ts'
import { generateCharacter, generateEnemy, generateBuild } from '../src/rules/build.ts'
import { assemble, checkDefaultStarter, funding } from '../src/rules/packages.ts'
import { party } from '../src/rules/party.ts'
import { members } from '../src/rules/combat.ts'
import { refresh, finishScene } from '../src/rules/runtime.ts'
import { compile } from '../src/rules/construction.ts'
import { enemyFlaws } from '../src/rules/enemyFlaws.ts'
import { rollEffects } from '../src/rules/conditions.ts'

test('Character Creation, R01 designer packages · Wealth, dedicated BP and general purchases stay separate', () => {
  const rows = [
    ['Flexible Basic', 100, 600, 0, 0, 200],
    ['Well-Rounded Basic', 100, 300, 200, 100, 200],
    ['Flexible Heroic', 150, 1200, 0, 0, 600],
    ['Well-Rounded Heroic', 150, 750, 300, 150, 600],
    ['Flexible Legendary', 200, 2000, 0, 0, 1200],
    ['Well-Rounded Legendary', 200, 1400, 400, 200, 1200],
  ] as const
  assert.deepEqual(
    characterPackages,
    rows.map((r) => r[0])
  )
  for (const [name, limit, skills, expertise, defend, flaws] of rows) {
    assert.deepEqual(budget(name), {
      limit,
      skills,
      expertise,
      defend,
      flaws,
      wealth: limit,
      universal: limit,
      minimum: limit / 5,
      maximum: (4 * limit) / 5,
    })
    for (let seed = 0; seed < 24; seed++) {
      const build = generateCharacter(seed, name)
      const { left, spent } = funding(name, build)
      assert.deepEqual(left, { expertise, defend: 0, general: 0, earned: 0 })
      assert.equal(
        spent.reduce((sum, x) => sum + x.dedicated, 0),
        defend
      )
      assert.equal(party(build, 0).wealth, limit)
      assert.ok(!build.skills.some((p) => ['Flaw', 'Expertise'].includes(p.fn)))
      if (name === 'Flexible Basic') {
        assert.deepEqual(build, generateBuild(seed))
        checkDefaultStarter(build)
      }
    }
  }
  assert.throws(() => budget('Flexible Mythic'))
})

test('Enemy Rules, R01 designer packages · full Flaw funding, exact rank equivalence and hard BP limits', () => {
  const rows = [
    ['Basic Foe', 100, 300, 100],
    ['Basic Elite', 125, 500, 250],
    ['Basic Boss', 150, 750, 450],
    ['Heroic Foe', 150, 750, 450],
    ['Heroic Elite', 175, 1050, 700],
    ['Heroic Boss', 200, 1400, 1000],
    ['Legendary Foe', 200, 1400, 1000],
    ['Legendary Elite', 225, 1800, 1350],
    ['Legendary Boss', 250, 2250, 1750],
    ['Mythic Foe', 250, 2250, 1750],
    ['Mythic Elite', 275, 2750, 2200],
    ['Mythic Boss', 300, 3300, 2700],
  ] as const
  assert.deepEqual(
    enemyPackages,
    rows.map((r) => r[0])
  )
  for (const [i, [name, limit, skills, flaws]] of rows.entries()) {
    assert.deepEqual(budget(name), {
      limit,
      skills,
      expertise: limit,
      defend: 0,
      flaws,
      universal: limit,
      minimum: limit / 5,
      maximum: (4 * limit) / 5,
    })
    validateUniversal(name, limit / 5, (limit * 4) / 5)
    assert.throws(() => validateUniversal(name, limit / 5 - 1, (limit * 4) / 5 + 1))
    const build = generateEnemy(49, name)
    if (i && name.endsWith('Foe')) assert.deepEqual(build, generateEnemy(49, rows[i - 1][0]))
    const { left, spent } = funding(name, build)
    assert.deepEqual(left, { expertise: limit, defend: 0, general: 0, earned: 0 })
    assert.equal(
      spent.reduce((n, p) => n + p.earned, 0),
      flaws
    )
    assert.equal(
      spent.reduce((n, p) => n + p.general, 0),
      skills
    )
    assert.throws(
      () => funding(name, { ...build, skills: build.skills.filter((p) => p.fn !== 'Flaw') }),
      /Budget exceeded/
    )
  }
})

test('Flaw Rules · Enemy weaknesses apply to real rolls or recurring Damage, grow and reset', () => {
  const seen = new Set<string>()
  for (let seed = 0; seed < 12; seed++) {
    const b = generateEnemy(seed, 'Mythic Boss')
    // Exercise the Bellwater rules subset explicitly. Standard opponents
    // now use exploitable weaknesses instead of these self-penalties.
    const attack = b.skills[0].name
    b.skills = b.skills.filter((p) => p.fn !== 'Flaw')
    for (const f of enemyFlaws(seed, 2700, { attack, damage: b.skills[0].labels[2] })) {
      b.skills.push(
        compile(f.name, f.points, [{ id: 'flaw.function' }, ...f.tags, f.bane], {
          context: { skills: b.skills.map((p) => p.name) },
        })
      )
    }
    const [u] = members('enemy', b, false)
    u.damage = 1
    refresh(u)
    const baseline = u.conditions.map((c) => c.magnitude)
    refresh(u, [{ type: 'receive', kind: 'Damage', success: true, labels: ['Fire'] }])
    for (const p of b.skills.filter((p) => p.fn === 'Flaw')) {
      const c = u.conditions.find((c) => c.origin === p.name)!
      assert.ok(!c.inactive && c.magnitude > p.magnitude!)
      seen.add(c.label)
      if (c.label === 'Recurring X') continue
      const names = c.x === 'Stamina' ? ['Stamina'] : c.x === 'Defend' ? ['Defend'] : [attack, 'Attack']
      const effects = rollEffects([c], names, true)
      assert.ok(effects.delta < 0 || effects.misfortune.length > 0, c.label)
    }
    finishScene(u)
    assert.deepEqual(
      u.conditions.map((c) => c.magnitude),
      baseline
    )
  }
  assert.deepEqual(seen, new Set(['Blind', 'Hinder X', 'Misfortune X', 'Recurring X']))
})

test('R27 · workshop uses earned points last, with independent Flaws confined to their owner', () => {
  const attack = {
    points: 100,
    required: ['function.action', 'effect.attack', 'damage.fire', 'range.any'],
  }
  const flaw = { name: 'Weakness', purpose: 'Flaw' as const, points: 100, required: ['bane.blind'] }
  const plan = {
    package: 'Well-Rounded Basic' as const,
    health: 60,
    skills: [
      { ...attack, name: 'Fire' },
      { ...attack, name: 'Wind' },
      { name: 'Pearl', points: 100, required: ['function.independent', 'independent.summon'] },
    ],
    independent: [{ ownerSkill: 'Pearl', skills: [{ ...attack, name: 'Spark' }, flaw] }],
  }
  const { ledger } = assemble(1, plan)
  assert.equal(ledger.left.general, 0)
  assert.equal(ledger.left.defend, 100)
  assert.equal(ledger.spent.at(-1)?.independent, 100)
  const over = { ...plan, skills: [...plan.skills, { ...attack, name: 'Frost' }] }
  assert.throws(() => assemble(1, over), /Budget exceeded/)
  const paid = assemble(1, { ...over, skills: [...over.skills, flaw] })
  assert.equal(paid.ledger.spent.find((p) => p.name === 'Frost')?.earned, 100)
  assert.throws(() => assemble(1, { ...plan, health: 81 }), /Universal/)
})
