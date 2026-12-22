import { test } from 'node:test'
import assert from 'node:assert/strict'
import { draft, plans, type Plan } from '../src/rules/starters.ts'
import { generateBuild } from '../src/rules/build.ts'
import { members } from '../src/rules/combat.ts'
import { prepare, useSkill, finish, refresh } from '../src/rules/runtime.ts'
import { lookup } from '../src/rules/library.ts'
import { resolveRoll } from '../src/dice.ts'
import { journey, encode, restore } from '../src/journey/journey.ts'
import { expedition } from '../src/encounters/generate.ts'

test('Three distinct plans, budgeted independently of opponent, slot and appearance', () => {
  const seen = new Set<Plan>()
  const partners = [0, 0, 0]
  for (let i = 0; i < 320; i++) {
    const seed = Math.imul(i + 1, 0x9e3779b9) >>> 0
    const cards = draft(seed)
    assert.deepEqual(cards, draft(seed))
    assert.equal(new Set(cards.map((c) => c.plan)).size, 3)
    const names = new Set<string>()
    let children = 0
    for (const j of [0, 1, 2] as const) {
      const b = generateBuild(seed, j)
      const { plan } = cards[j]
      if (!seen.has(plan)) {
        const pc = journey(seed, j)
        assert.deepEqual(b, pc.party.build)
        assert.deepEqual(restore(encode(pc)).party.build, b)
        assert.deepEqual(expedition({ seed, choice: j, kind: 'Skirmish' }).player, b)
        assert.throws(() =>
          restore(JSON.stringify({ ...JSON.parse(encode(pc)), version: 'journey-v13' }))
        )
      }
      seen.add(plan)
      for (const p of b.skills) {
        assert(!names.has(p.name))
        names.add(p.name)
        assert.equal(p.points, 100)
        assert.equal(p.purpose, 'Skill')
        assert.ok(p.cost >= 0)
        assert(!p.labels.some((t) => /Fatigue|Expertise/.test(t)))
      }
      const extra = b.skills.filter((p) => p.fn === 'Action' && p.labels.includes('Attack')).slice(1)
      assert.equal(extra.length, Number(plan === 'Seal Cutter' || plan === 'Town Crier'))
      for (const p of extra) {
        assert.ok(p.labels.some((t) => t.startsWith('If Target ')))
        assert.ok(
          p.bindings.some(
            (t) => t.id.startsWith('damage.') && b.skills[0].bindings.some((first) => first.id === t.id)
          )
        )
      }
      children += b.independent.length
      partners[j] += b.independent.length
      for (const child of b.independent) {
        assert.equal(
          child.flaws.reduce((sum, p) => sum + p.points, 0),
          100
        )
        assert.ok(
          child.flaws.every((p) =>
            p.labels.some(
              (l) =>
                l.startsWith('Amplify ') ||
                [
                  'Reduce Recover',
                  'Reduce Boon',
                  'Reduce Remove Bane',
                  'Reduce Environmental Boon',
                ].includes(l)
            )
          )
        )
        const body = b.skills.find((p) => p.name === child.ownerSkill)!
        if (body.labels.includes('Self-Directed')) {
          assert(body.labels.includes('Autonomous 1'))
          assert.equal(child.skills[0].fn, 'Action')
          assert(!child.skills[0].labels.includes('1 Free'))
        } else {
          assert.equal(child.skills[0].fn, 'Reaction')
          assert.ok(child.skills[0].labels.includes('1 Free'))
        }
      }
    }
    assert.ok(children <= 1)
  }
  assert.equal(seen.size, plans.length)
  for (const n of partners) assert.ok(n > 0 && n < 32)
  assert.throws(() => generateBuild(0, 3))
  assert.throws(() => generateBuild(-1))
})

test('A missed opener leaves a supported retry for one AP, without a partner or stored Boons', () => {
  const done = new Set<Plan>()
  for (let i = 0; i < 400 && done.size < plans.length; i++) {
    for (const [slot, card] of draft(i).entries()) {
      if (done.has(card.plan)) continue
      done.add(card.plan)
      const b = generateBuild(i, slot)
      const [pc] = members('pc', b, true)
      const [foe] = members('foe', b, false)
      const field = [pc, foe]
      foe.zone = 2
      pc.zone = 1
      pc.ap = 2
      foe.conditions = []
      pc.damage = Math.floor(pc.threshold / 2)
      refresh(pc)
      const p = b.skills[0]
      const cmd = {
        active: 'pc',
        targets: ['foe'],
        round: 1,
        turn: 1,
        damage: lookup(p.bindings.find((t) => t.id.startsWith('damage.'))!.id).label,
      }
      const before = prepare(field, pc, p.name, cmd)
      const ten = Array.from(
        { length: 100 },
        (_, i) => resolveRoll(i + 1, before.total, before.mode).degrees
      ).filter((d) => d >= 10)
      assert.ok(ten.length >= 60)
      const miss = useSkill(field, pc, p.name, cmd, 98)
      assert.ok(miss.roll.degrees < 0)
      finish(field, miss.frame!, { turn: 1 })
      assert.equal(pc.ap, 1)
      const retry = prepare(field, pc, p.name, cmd)
      assert.ok(retry.total > p.total!)
      assert.equal(retry.cost.required, 1)
    }
  }
  assert.equal(done.size, plans.length)
})
