// SRD 38 Upgrading a Skill. The designer extends the exception and funding
// to Tag Rewards in Crawl. Test public menus, turn declarations and replay.
import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, encode, restore, singleTagGenerator } from '../src/journey/journey.ts'
import { valleyJourney as journey } from '../scripts/valley-fixture.ts'
import { item } from '../src/journey/goods.ts'
import { stepParty, upgradeRepairs } from '../src/rules/party.ts'
import { declareUse } from '../src/rules/resolution.ts'
import { finished } from '../src/rules/combat.ts'
import { pick } from '../scripts/policy.ts'
import { visit } from '../scripts/play-route.ts'

function improve(seed: number, name: string, choice: 0 | 2 = 0, rng?: number) {
  const skill = { name }
  const trained = stepParty(journey(seed, choice).party, { type: 'training', train: [skill] })
  return stepParty({ ...trained, rng: rng ?? trained.rng }, { type: 'improve', skill })
}
const steal = { name: 'Steal Luck' }
const fuse = { type: 'fuse', primary: steal, secondary: { name: 'False Shrine' } } as const
const attack = { id: 'effect.attack' }
const fire = { id: 'damage.fire' }
const bolster = { id: 'effect.bolster' }

test('Improvement can turn a Remove Reaction into an Attack with Damage or a Bane', () => {
  for (const [rng, kind] of [
    [undefined, 'Damage'],
    [1, 'Bane'],
  ] as const) {
    const m = improve(59, steal.name, 2, rng)
    const add = m.pending!.choices.findIndex((b) => b.id === attack.id)
    const s = stepParty(m, { type: 'upgrade', add })
    const p = item(s, steal)
    assert.equal(p.points, 102)
    assert.equal(p.total, p.points - p.cost)
    const u = { ...s.field[0], zone: 1 }
    const foe = { ...u, id: 'foe', allied: false }
    const action = declareUse(
      p.bindings,
      u,
      [u, foe],
      { targets: [foe.id] },
      {
        kind: 'Action',
        tags: ['Attack'],
        effects: [{ kind: 'Bane', label: 'Misfortune Attack' }],
        source: u.id,
        targets: [foe.id],
        initial: 12,
        resolved: { [foe.id]: [{kind:'Bane',label:'Misfortune Attack',success:true}] },
      }
    )
    assert.equal(action.parts[0].effects[0].effect.kind, kind)
  }
})

test('Fusion charges both Tags against the real gain and permits an ordinary removal', () => {
  const j = advance(journey(59, 2), fuse)
  assert.deepEqual(j.party.pending!.companions?.[1], fire)
  assert.equal(item(advance(j, { type: 'upgrade' }).party, steal).total, 105)
  const accepted = advance(j, { type: 'upgrade', add: 1 })
  assert.equal(item(accepted.party, steal).total, 90)
  assert.equal(accepted.evolution?.companion, 'Fire')
  const removed = advance(j, { type: 'upgrade', add: 1, remove: 8 })
  assert.equal(item(removed.party, steal).total, 80)
  assert.throws(() => advance(j, { type: 'upgrade', add: 1, remove: 8, repair: 0 }))
  for (const s of [j, accepted, removed]) assert.deepEqual(restore(encode(s)), s)
})

test('A Bolster companion adds a Boon to the original Recovery', () => {
  const primary = { name: 'Still Water' }
  const j = advance(journey(12, 0), { type: 'fuse', primary, secondary: { name: 'Ride the Swell' } })
  const s = advance(j, { type: 'upgrade', add: 1 }).party
  const p = item(s, primary)
  assert.ok(p.labels.includes('Bolster') && p.labels.includes('Boost Remove Bane'))
  const u = { ...s.field[0], zone: 1, damage: 10 }
  const use = declareUse(p.bindings, u, [u], { targets: [u.id] })
  assert.deepEqual(
    use.parts[0].effects.map((x) => x.effect.kind),
    ['Recover', 'Boon']
  )
})

test('Only necessary paired removals are available and neither half can be silently lost', () => {
  for (const [seed, name, total, kept] of [
    [0, 'Shard Knife', 64, 'Remove Boon'],
    [36, 'Trip the Brake', 99, 'Move'],
  ] as const) {
    const m = improve(seed, name)
    assert.deepEqual(upgradeRepairs(m, undefined, 1), [{ remove: 3 }])
    for (const remove of [1, 3]) {
      assert.throws(() => stepParty(m, { type: 'upgrade', remove }))
      const p = item(stepParty(m, { type: 'upgrade', remove, repair: 0 }), { name })
      assert.equal(p.total, total)
      assert.equal(p.labels[1], kept)
      assert.equal(p.labels.length, item(m, { name }).labels.length - 2)
    }
    assert.throws(() => stepParty(m, { type: 'upgrade', remove: 2, repair: 0 }))
  }
  const hive = improve(2, 'Hive Sting')
  assert.deepEqual(upgradeRepairs(hive, undefined, 1), [])
  assert.throws(() => stepParty(hive, { type: 'upgrade', remove: 1, repair: 0 }))
})

test('An exchange can spend its one additional change on a removal or a replacement', () => {
  const primary = { name: 'Shard Knife' }
  const j = advance(journey(0, 0), { type: 'fuse', primary, secondary: { name: 'Slip the Surface' } })
  for (const repair of [0, 1]) {
    const n = advance(j, { type: 'upgrade', add: 2, remove: 3, repair })
    const p = item(n.party, primary)
    assert.ok(p.labels.includes('Lucky'))
    assert.ok(!p.labels.includes('Slashing'))
    assert.equal(p.labels.includes('Attack'), repair === 1)
    assert.equal(p.points, 125)
    assert.equal(p.points, p.total! + p.cost)
    assert.equal(n.evolution?.companion, repair === 1 ? 'Recurring Slashing' : undefined)
    assert.deepEqual(restore(encode(n)), n)
  }
  assert.throws(() => advance(j, { type: 'upgrade', add: 2, remove: 3, repair: 999 }))
})

test('Funded grants pay for both additions only when the second is mandatory', () => {
  const s = journey(59, 2).party
  const grant = { type: 'awardTag', skill: steal, tag: attack } as const
  const after = stepParty(s, { ...grant, companion: fire })
  const p = item(after, steal)
  assert.deepEqual([p.points, p.total], [115, 80])
  assert.throws(() => stepParty(s, grant))
  for (const companion of [bolster, { id: 'bane.control' }, { id: 'unique.versatile' }])
    assert.throws(() => stepParty(s, { ...grant, companion }))
  assert.throws(() =>
    stepParty(after, { ...grant, tag: { id: 'damage.void' }, companion: { id: 'damage.cold' } })
  )
  assert.throws(() => stepParty(s, { ...grant, tag: attack, companion: { id: 'unique.lucky' } }))
  assert.equal(item(s, steal).points, 100)
})

test('Victory offers fund both Tags together, including alternate Rewards, and allow declining', () => {
  for (const [seed, name, alternate] of [
    [117, 'Cross Stitch', false],
    [26, 'Second Guess', true],
  ] as const) {
    let j = visit(journey(seed, 2), 8)
    while (!finished(j.battle!.combat)) {
      const b = j.battle!
      j = advance(j, { type: 'pick', index: b.next.options.indexOf(pick(b)) })
    }
    const won = advance(j, { type: 'finish' })
    const accept = advance(won, {
      type: 'reward',
      accept: true,
      ...(alternate ? { alternate: true as const } : {}),
    })
    const before = item(won.party, { name })
    const after = item(accept.party, { name })
    assert.equal(after.points, before.points + 15)
    assert.equal(after.total, before.total)
    assert.equal(accept.evolution?.tag, 'Bolster')
    assert.equal(accept.evolution?.companion, alternate ? 'Boost Attack' : 'Amplify Remove Bane')
    assert.ok(after.labels.includes(accept.evolution!.companion!))
    assert.deepEqual(item(advance(won, { type: 'reward', accept: false }).party, { name }), before)
    assert.deepEqual(restore(encode(accept)), accept)
  }
})

test('Previous offer indices replay without acquiring a companion or repair', () => {
  const old = advance(journey(59, 2, undefined, undefined, singleTagGenerator), fuse)
  assert.equal(old.party.pending?.companions, undefined)
  assert.deepEqual(upgradeRepairs(old.party, 1, 2), [])
  assert.throws(() => advance(old, { type: 'upgrade', remove: 2, repair: 0 }))
  for (const add of [0, 1, 2]) {
    const n = advance(old, { type: 'upgrade', add })
    assert.deepEqual(restore(encode(n)), n)
    assert.equal(n.evolution?.companion, undefined)
  }
})

test('A Passive keeps BP remainders and a funded credit cannot cancel the other Tag’s price', () => {
  const skill = { name: 'Refraction' }
  const m = improve(0, skill.name, 0, 2)
  const tag = m.pending!.choices[1],
    companion = m.pending!.companions![1]!
  assert.equal(tag.id, 'restriction.x-activation')
  assert.equal(companion.id, 'unique.activated')
  const paid = item(stepParty(m, { type: 'upgrade', add: 1 }), skill)
  assert.deepEqual([paid.points, paid.cost, paid.magnitude, paid.remainder], [104, 40, 12, 4])
  // Cooldown 1 credits 10 and Activated costs 10. Fund both, never their net.
  const grant = stepParty(journey(0, 0).party, { type: 'awardTag', skill, tag, companion })
  const funded = item(grant, skill)
  assert.deepEqual([funded.points, funded.cost, funded.magnitude, funded.remainder], [120, 40, 16, 0])
})

test('A negative Tag price is not a missing requirement', () => {
  const m = improve(2, 'Call the Swarm')
  assert.deepEqual(upgradeRepairs(m, undefined, 3), [])
  assert.throws(() => stepParty(m, { type: 'upgrade', remove: 3 }), /Negative cost/)
  assert.throws(() => stepParty(m, { type: 'upgrade', remove: 3, repair: 0 }), /necessary/)
})
