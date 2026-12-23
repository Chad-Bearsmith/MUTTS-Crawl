// Designer rulings for Build Review 10. SRD 35 Skill Advancement,
// Independent Skills, Skill Tags and Wealth & Rewards.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, restore, encode, type Journey } from '../src/journey/journey.ts'
import { valleyJourney as journey } from '../scripts/valley-fixture.ts'
import {
  type Bonus,
  otherBonus,
  bonus,
  drop,
  item,
  stock,
  price,
  inventory,
} from '../src/journey/goods.ts'
import { budget, enemyPackages } from '../src/rules/creation.ts'
import { additionCost } from '../src/rules/library.ts'
import { labelOf } from '../src/rules/bindings.ts'
import { collect, stepParty } from '../src/rules/party.ts'
import { growthOffers } from '../src/rules/growth.ts'
import { prepare } from '../src/rules/runtime.ts'
import { finished } from '../src/rules/combat.ts'
import { visitSite, clearBelfry, enterDungeon } from '../scripts/belfry.ts'
import { pick } from '../scripts/policy.ts'

function victory(start: Journey) {
  let j = visitSite(start, 8)
  while (!finished(j.battle!.combat)) {
    const b = j.battle!
    assert.ok(b.picks.length < 150)
    j = advance(j, { type: 'pick', index: b.next.options.indexOf(pick(b)) })
  }
  assert.equal(j.battle!.combat.stage, 'won')
  return j
}

test('Review 10 · one real Skill prize, two owners, no double grant or nested Independent', () => {
  // Recorded 0.8.11 purchases and decisions use the original Journey generator.
  const win = victory(journey(196, 2, undefined, true))
  const j = restore(encode(advance(win, { type: 'finish' })))
  const grant = j.alternatives![0],
    recipient = grant.recipient!,
    ref = { name: grant.skill.name, independent: recipient }
  assert.equal(recipient, 'Latch')
  assert.equal(grant.skill.points, 100)
  assert.throws(() => advance(j, { type: 'reward', accept: true, recipient: 'fake' }), /recipient/)
  assert.throws(() => advance(j, { type: 'reward', accept: false, recipient }), /recipient/)
  assert.throws(() => advance(j, { type: 'awardSkill', skill: grant.skill } as never))
  assert.equal(j.otherOffers?.length, 2)
  assert.throws(() => advance(j, { type: 'reward', accept: false, alternate: true }))
  for (const to of [undefined, recipient]) {
    const branch = advance(j, {
      type: 'reward',
      accept: true,
      alternate: true,
      ...(to ? { recipient: to } : {}),
    })
    const alt: Bonus = j.otherOffers!.find((b) => b.type === 'awardSkill' && b.recipient === to)!
    assert.ok(alt.type === 'awardSkill')
    assert.equal(item(branch.party, { name: alt.skill.name, independent: to }).points, 100)
    assert.equal(branch.otherOffers, undefined)
    assert.deepEqual(restore(encode(branch)), branch)
    assert.throws(() => advance(branch, { type: 'reward', accept: true }))
  }
  const player = advance(j, { type: 'reward', accept: true })
  assert.equal(player.party.build.skills.length, j.party.build.skills.length + 1)
  assert.equal(player.party.build.independent[0].skills.length, 1)
  const declined = advance(j, { type: 'reward', accept: false })
  assert.deepEqual(declined.party, j.party)
  const next = advance(j, { type: 'reward', accept: true, recipient })
  assert.deepEqual(restore(encode(next)), next)
  assert.deepEqual(next.party.build.skills, j.party.build.skills)
  assert.deepEqual(next.party.build.independent[0].flaws, j.party.build.independent[0].flaws)
  assert.equal(item(next.party, ref).name, grant.skill.name)
  assert.throws(() => advance(next, { type: 'reward', accept: true, recipient }))
  assert.throws(() => stepParty(next.party, grant))
  assert.throws(() => stepParty(j.party, { ...grant, independent: { skills: [], flaws: [] } }))
  const trained = stepParty(next.party, { type: 'training', train: [ref] })
  const marked = stepParty(trained, { type: 'improve', skill: ref })
  const improved = stepParty(marked, { type: 'upgrade' })
  assert.ok(item(improved, ref).points > 100)
  improved.field[1].marks.push(grant.skill.name)
  collect(improved)
  assert.equal(
    improved.marks.some((m) => m.name === ref.name && m.independent === recipient),
    grant.skill.fn !== 'Passive'
  )
  // The Journey's active encounter is the authority, not a caller-supplied price.
  for (const [tier, points] of [
    ['Basic Elite', 125],
    ['Basic Boss', 150],
  ] as const) {
    const higher = advance(
      { ...win, battle: { ...win.battle!, tiers: { enemy0: tier } } },
      { type: 'finish' }
    )
    assert.ok(higher.offer?.type === 'awardSkill')
    assert.equal(higher.offer.skill.points, points)
    assert.equal(higher.alternatives![0].skill.points, points)
  }
})

test('Review 10 · 12 tier ceilings change the prize, never the roll or FP accounting', () => {
  const s = journey(6, 0).party
  for (const tier of enemyPackages) {
    const limit = budget(tier).limit
    for (let i = 1; i <= 9; i++) {
      const t = drop(68, i, tier)
      assert.deepEqual(t, { ...drop(68, i), tier })
      const companion = bonus(s, { ...t, kind: 'Independent' })
      assert.ok(companion?.type === 'awardSkill' && companion.independent)
      const {
        skill,
        independent: { skills, flaws },
      } = companion
      assert.equal(skill.points, limit)
      assert.equal(skills[0].points, limit)
      assert.equal(
        flaws.reduce((sum, p) => sum + p.points, 0),
        limit
      )
      assert.ok(flaws.every((p) => p.labels.some((l) => l.startsWith('Amplify '))))
      assert.equal(skills[0].labels.includes('1 Free'), !skills[0].labels.includes('Innate'))
      if (skills[0].labels.includes('Innate')) assert.ok(skills[0].labels.includes('Defend'))
      assert.ok(!skills[0].labels.includes('Attack'))
      const next = stepParty(s, companion)
      for (const recipient of [undefined, skill.name]) {
        const grant = bonus(next, { ...t, kind: 'Skill' }, recipient)
        assert.ok(grant?.type === 'awardSkill')
        assert.equal(grant.skill.points, limit)
        assert.equal(grant.recipient, recipient)
        const result = stepParty(next, grant)
        assert.equal(result.build.independent.at(-1)!.skills.length, recipient ? 2 : 1)
      }
      assert.deepEqual(bonus(s, { ...t, kind: 'Tag' }), bonus(s, { ...drop(68, i), kind: 'Tag' }))
    }
  }
})
test('Review 10 · all three exchanges show their cost and require confirmation', () => {
  const skill = { name: 'Flicker' }
  let returned = journey(58, 0, undefined, true)
  for (let i = 0; i < 2; i++)
    returned = advance(enterDungeon(returned, true), { type: 'useSite', index: 0 })
  const j = advance(
    advance(clearBelfry(enterDungeon(returned, true)), { type: 'training', train: [skill] }),
    {
      type: 'improve',
      skill,
    }
  )
  const a = j.party.pending!
  assert.deepEqual(a.choices.map((b) => labelOf(b)).sort(), ['Autonomous 1', 'Reset', 'Summon'])
  for (const [add, b] of a.choices.entries()) {
    const remove = a.exchanges![add]!
    assert.equal(item(j.party, skill).labels[remove], 'Detached')
    assert.throws(() => advance(j, { type: 'upgrade', add }), /exchange/)
    const after = advance(j, { type: 'upgrade', remove, add })
    assert.deepEqual(restore(encode(after)), after)
    const p = item(after.party, skill)
    assert.ok(p.labels.includes(labelOf(b)))
    assert.ok(!p.labels.includes('Detached'))
    assert.equal(p.total!, b.id === 'independent.autonomous-n' ? 2 : 27)
  }
  const keep = advance(j, { type: 'upgrade' })
  assert.equal(item(keep.party, skill).total, 40 + a.gain)
})
test('Review 10 · both broad Banes stay in funded and affordable paid pools', () => {
  const s = journey(23, 0, undefined, true).party
  const got = new Set<string>()
  for (const seed of [90, 1221]) {
    const a = bonus(s, drop(seed, 1))
    assert.ok(a?.type === 'awardTag')
    got.add(a.tag.id)
    const q = item(stepParty(s, a), a.skill)
    assert.equal(q.points, 140)
    assert.equal(q.total, item(s, a.skill).total)
  }
  assert.deepEqual(got, new Set(['bane.hinder', 'bane.misfortune']))
  for (let i = 0; i < 75 && got.size; i++) {
    const base = journey(i, 0).party
    const a = bonus(base, { ...drop(1, i, 'Legendary Boss'), kind: 'Skill' })
    assert.ok(a?.type === 'awardSkill')
    if (!a.skill.labels.includes('Attack')) continue
    const skill = { name: a.skill.name }
    const state = stepParty(
      { ...stepParty(base, a), wealth: 9999 },
      { type: 'training', train: [skill] }
    )
    for (let rng = 1; rng <= 32; rng++) {
      const m = stepParty({ ...state, rng }, { type: 'improve', skill })
      for (const [add, tag] of m.pending!.choices.entries()) {
        if (got.delete(tag.id))
          assert.equal(
            item(stepParty(m, { type: 'upgrade', add }), skill).total,
            a.skill.total! + m.pending!.gain - 40
          )
      }
    }
  }
  assert.equal(got.size, 0)
})
test('An earlier prize or equipment replay cannot replace the current Journey rules', () => {
  const pending = advance(victory(journey(196, 2)), { type: 'finish' })
  const equipment = advance(journey(0, 0), { type: 'buy', index: 1 })
  for (const j of [pending, equipment]) {
    const raw = encode(j)
    assert.deepEqual(restore(raw), j)
    for (const version of [
      'journey-v15',
      'journey-v14',
      'journey-v14-review09',
      'review11-journey-v15',
    ]) {
      assert.throws(() => restore(JSON.stringify({ ...JSON.parse(raw), version })), /Invalid Journey/)
    }
  }
})
test('Review 10 · all equipment slots are priced, transferable and ineligible for Improvement', () => {
  const seen = new Set<string>()
  for (let i = 1; i <= 48; i++) {
    const s = journey(i, 0).party
    s.wealth = 10000
    const list = stock(i, 1, !!(i % 2), s)
    for (const [idx, { price: fee, skill }] of list.entries()) {
      seen.add(skill.name)
      assert.ok(skill.labels.includes('Transferable') && skill.labels.includes('No Improvement'))
      assert.equal(fee, price(skill.points))
      if (idx === 1) assert.ok(skill.labels.includes('5 Uses') && skill.labels.includes('Recover'))
      if (skill.labels.includes('Attack')) {
        assert.ok(skill.total! >= 70)
        assert.ok(['Blind', 'Immobile', 'Remove Boon'].some((l) => skill.labels.includes(l)))
      }
      const bought = stepParty(s, { type: 'buyEquipment', skill, price: fee })
      assert.deepEqual(stock(i, 1, !!(i % 2), bought), list)
      assert.throws(() => stepParty(bought, { type: 'training', train: [{ name: skill.name }] }))
    }
  }
  assert.ok(seen.size >= 16)
})
test('Review 10 · long campaigns keep rolling after common needs are met', () => {
  let s = journey(6, 0).party
  for (let i = 0; i < 45; i++) {
    const table = drop(6, i)
    const a = bonus(s, { ...table, kind: 'Skill' })!
    s = stepParty(s, a)
    const b = bonus(s, { ...table, kind: 'Tag' })
    if (b) s = stepParty(s, b)
  }
  assert.equal(inventory(s).length, 53)
})

test('A learned Reaction marks the Independent and survives later ownership changes', () => {
  const s = journey(196, 2, undefined, true).party
  const child = s.build.independent[0]
  for (let i = 1; i < 90; i++) {
    const grant = bonus(s, { ...drop(196, i), kind: 'Skill' }, child.ownerSkill)
    if (grant?.type !== 'awardSkill' || grant.skill.fn !== 'Reaction') continue
    const next = stepParty(s, grant)
    const ref = { name: grant.skill.name, independent: child.ownerSkill }
    next.field[1].marks.push(ref.name)
    collect(next)
    assert.deepEqual(next.marks, [ref])
    const gear = stock(196, i, false, s)[1].skill
    const bought = stepParty(next, { type: 'buyEquipment', price: price(gear.points), skill: gear })
    const given = stepParty(bought, {
      type: 'transfer',
      name: gear.name,
      from: 'player',
      to: next.field[1].id,
    })
    assert.deepEqual(item(given, ref), grant.skill)
    assert.deepEqual(given.marks, [ref])
    assert.throws(() =>
      stepParty(given, { type: 'transfer', name: ref.name, from: next.field[1].id, to: 'player' })
    )
    return
  }
  assert.fail('Expected an available Reaction')
})

test('A new Damage choice keeps the original Attack and prices the extra type at 5 BP', () => {
  const s = journey(1, 0, undefined, true).party,
    ref = { name: 'Halo Dust' }
  const n = stepParty(stepParty(s, { type: 'training', train: [ref] }), { type: 'improve', skill: ref })
  const add = n.pending!.choices.findIndex((b) => b.id === 'damage.fire')
  assert.ok(add >= 0)
  const next = stepParty(n, { type: 'upgrade', add }),
    p = item(next, ref)
  assert.equal(p.total, item(s, ref).total! + n.pending!.gain - 5)
  const funded = stepParty(s, { type: 'awardTag', skill: ref, tag: n.pending!.choices[add] })
  assert.equal(item(funded, ref).points, 105)
  assert.equal(item(funded, ref).total, item(s, ref).total)
  const pc = next.field[0]
  pc.zone = 1
  pc.ap = 2
  const foe = { ...structuredClone(pc), id: 'foe', zone: 2, allied: false, conditions: [] }
  const roll = (damage: string) =>
    prepare([pc, foe], pc, ref.name, { active: pc.id, round: 1, turn: 1, targets: ['foe'], damage })
  assert.equal(roll('Radiant').mode, 'advantage')
  assert.equal(roll('Fire').mode, 'ordinary')
  assert.throws(() => roll('Void'))
})
test('An alternate Tag or companion is a separate, legal choice at the same reward tier', () => {
  for (let i = 1; i <= 24; i++) {
    const s = journey(i, 0).party
    for (const kind of ['Tag', 'Independent', 'Skill'] as const) {
      const table = { ...drop(i, 1, 'Basic Elite'), kind }
      const a = bonus(s, table)!,
        b = otherBonus(s, table, a)!
      assert.ok(b && b.type === a.type)
      assert.notDeepEqual(a, b)
      const result = stepParty(s, b)
      if (b.type === 'awardTag') {
        const old = item(s, b.skill),
          p = item(result, b.skill)
        // Funding pays the absolute price. Restrictions return BP, and the
        // Trigger cap can make the charged amount smaller than the grant.
        const grant =
          Math.abs(additionCost(old.bindings, b.tag)) +
          (b.companion ? Math.abs(additionCost([...old.bindings, b.tag], b.companion)) : 0)
        assert.equal(p.points, old.points + grant)
        const available = old.points + grant - p.cost
        if (old.fn === 'Passive') {
          assert.equal(p.magnitude, Math.floor(available / 5))
          assert.equal(p.remainder, available % 5)
        } else assert.equal(p.total, available)
        assert(available >= old.points - old.cost)
      } else {
        assert.equal(b.skill.points, 125)
        if (a.type === 'awardSkill' && a.independent)
          assert.notEqual(a.independent.skills[0].name, b.independent!.skills[0].name)
      }
    }
  }
})

test('Upgrade · legal choices fill all three slots even when the first draw runs out', () => {
  const s = journey(84, 0).party
  for (const { p, ref } of inventory(s)) {
    const command = { type: 'improve', skill: ref } as const
    const training = stepParty(s, { type: 'training', train: [ref] })
    const rolled = stepParty(training, command)
    const { choices, exchanges } = rolled.pending!
    assert.equal(new Set(choices.map((b) => labelOf(b))).size, p.fn === 'Universal' ? 0 : 3, p.name)
    assert.deepEqual(stepParty(training, command).pending, rolled.pending)
    for (const [add, tag] of choices.entries()) {
      const next = stepParty(rolled, { type: 'upgrade', add, remove: exchanges?.[add] ?? undefined })
      assert.ok(item(next, ref).labels.includes(labelOf(tag)))
      assert.equal(next.rng, rolled.rng)
    }
  }
})

test('Upgrade · alternate bindings count, rejected Tags and repeated labels do not', () => {
  const s = journey(1, 0, undefined, true).party,
    ref = { name: 'Halo Dust' },
    p = item(s, ref)
  // Only these variants of the same Bane can pass the confirmation check.
  for (const count of [0, 1, 2, 3, 4]) {
    const valid = ['Cold', 'Fire', 'Piercing', 'Acid'].slice(0, count).map((x) => 'Recurring ' + x)
    const result = growthOffers(s, ref, p, 82, 2, (b) => {
      if (!valid.includes(labelOf(b))) throw Error('Unavailable')
    })
    assert.equal(result.length, Math.min(count, 3))
    const names = result.map((c) => labelOf(c.tag))
    assert.equal(names.length, new Set(names).size)
    assert.ok(names.every((l) => valid.includes(l)))
  }
})

test('Fusion and Improvement both offer three choices and a BP-only result', () => {
  const s = journey(1, 0, undefined, true).party
  s.wealth = 10000
  const primary = { name: 'Halo Dust' }
  const fused = stepParty(s, { type: 'fuse', primary, secondary: { name: 'Night Flight' } })
  assert.equal(fused.pending!.choices.length, 3)
  assert.equal(item(stepParty(fused, { type: 'upgrade' }), primary).points, 125)
  for (const [add, tag] of fused.pending!.choices.entries()) {
    const next = stepParty(fused, {
      type: 'upgrade',
      add,
      remove: fused.pending!.exchanges?.[add] ?? undefined,
    })
    assert.ok(item(next, primary).labels.includes(labelOf(tag)))
  }
})
