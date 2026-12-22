// SRD Independent Skills, AP at the beginning of a turn and Trigger Events.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  journey,
  encode,
  restore,
  variedPartnerGenerator,
  partnerGenerator,
} from '../src/journey/journey.ts'
import { prize } from '../src/journey/prizes.ts'
import { grant, prepare, useSkill, finish } from '../src/rules/runtime.ts'
import { members } from '../src/rules/combat.ts'
import { stepParty } from '../src/rules/party.ts'
import { generateBuild } from '../src/rules/starters.ts'
import { generateEnemy } from '../src/rules/enemy.ts'
import { partnerOptions, makeBody, makeResponse } from '../src/rules/partnerRoles.ts'
import { budget, enemyPackages } from '../src/rules/creation.ts'

test('Review 41 · independent Actions use their own grant once per turn and cannot borrow', () => {
  const s = journey(38, 0, undefined, undefined, variedPartnerGenerator).party
  for (const [ticket, points, n] of [
    [2, 100, 1],
    [292, 175, 2],
  ]) {
    const award = prize(s, ticket, points, true)
    const b = stepParty(s, award).build
    const field = [...members('player', b, true), ...members('enemy0', generateEnemy(23), false)]
    const [owner, u, enemy] = field
    const name = b.independent[0].skills[0].name
    assert.equal(name, 'Silken Snare')
    assert.deepEqual(u.body!.labels, ['Independent', 'Autonomous ' + n, 'Self-Directed'])
    assert.equal(u.body!.total, points - 50 - 50 * n + 25)
    owner.ap = 3
    owner.zone = u.zone = 2
    enemy.zone = 3
    const cmd = { active: owner.id, round: 1, turn: 1, targets: [enemy.id], ownAP: 1, free: false }
    assert.equal(u.ap, 0)
    assert.throws(() => prepare(field, u, name, cmd))
    grant(u, 1)
    assert.equal(u.ap, n)
    assert.throws(() => prepare(field, u, name, { ...cmd, ownAP: 0 }))
    assert.deepEqual(prepare(field, u, name, cmd).split, { own: 1, parent: 0 })
    for (let i = 0; i < n; i++) {
      const result = useSkill(field, u, name, cmd, 31)
      finish(field, result.frame!)
      grant(u, 1)
      assert.equal(u.ap, n - 1 - i)
      assert.equal(owner.ap, 3)
    }
    assert.throws(() => prepare(field, u, name, cmd))
    grant(u, 2)
    grant(u, 3)
    assert.equal(u.ap, n)
    owner.defeated = true
    assert.deepEqual(prepare(field, u, name, { ...cmd, turn: 3, round: 3 }).split, { own: 1, parent: 0 })
  }
})

test('Review 41 · do not offer a missing trigger or manufacture a named resource', () => {
  const blocked = generateBuild(38, 0).skills
  const blind = partnerOptions(blocked, 2, 100, 'Psychic')
  assert(
    !blind.some(
      (p) => p.role === 'Keeper' || p.tags.some((t) => typeof t === 'object' && t.id === 'trigger.on-x')
    )
  )
  const stock = generateBuild(1936384785, 1).skills
  const supply = partnerOptions(stock, 7, 100, 'Slashing').find((p) => p.role === 'Keeper')!
  assert(makeResponse(supply, 100).labels.includes('Momentum Boon'))
  assert(stock.some((q) => q.bindings.some((t) => t.id === 'restriction.use-n-x' && t.x === 'Momentum')))
  const offers = partnerOptions([], 7, 100, 'Fire')
  assert(!offers.some((p) => p.role === 'Scabbard'))
})

test('Review 41 · every job compiles at every tier, including the short-range miss and delayed venom', () => {
  const seen = new Set(),
    jobs = new Set()
  const builds = [generateBuild(1457684129, 2), generateBuild(1936384785, 1)]
  const tiers = new Set(enemyPackages.map((t) => budget(t).limit))
  for (const b of builds) {
    const attack = b.skills.find((p) => p.fn === 'Action' && p.labels.includes('Attack'))!
    const damage = attack.labels[attack.bindings.findIndex((t) => t.id.startsWith('damage.'))]
    for (const bp of tiers)
      for (let seed = 0; seed < 16; seed++) {
        for (const p of partnerOptions(b.skills, seed, bp, damage)) {
          const skill = makeResponse(p, bp),
            body = makeBody(p.role, p, bp, seed, true)
          assert(skill.cost >= 0 && skill.total! > 0 && body.total! > 0)
          assert.equal(skill.fn === 'Action', body.labels.includes('Self-Directed'))
          if (skill.fn === 'Reaction')
            assert(skill.labels.includes('1 Free') || skill.labels.includes('Innate'))
          if (body.labels.includes('Autonomous 2')) {
            assert(bp >= 175)
            assert.notEqual(p.job, 'rescue')
          }
          seen.add(p.role)
          jobs.add(p.job)
        }
      }
  }
  assert.equal(seen.size, 34)
  assert.equal(jobs.size, 9)
})

test('Review 41 · Wisp shares the school it can use. Old saves retain the original Support and reach', () => {
  const prev = journey(1457684129, 2, undefined, undefined, partnerGenerator)
  const next = journey(1457684129, 2, undefined, undefined, variedPartnerGenerator)
  for (const j of [prev, next]) {
    const restored = restore(encode(j))
    assert.deepEqual(restored.party, j.party)
    const b = j.party.build,
      p = b.independent[0].skills[0]
    const focus = j === prev ? 'Support' : 'Attack'
    assert(p.labels.includes(focus))
    assert(p.labels.includes('Any'))
    assert(b.skills.some((q) => q.labels.includes('Shared') && q.labels.includes('Boost ' + focus)))
  }
  assert.equal(next.party.build.independent[0].skills[0].name, 'Crack the Shell')
})
