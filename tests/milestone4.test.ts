import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  adjustedTotal,
  ai,
  legal,
  replay,
  start,
  step,
  restriction,
  defeated,
  threshold,
  retention,
  updateThreshold,
} from './previous.ts'
import { readSave, serialize } from '../src/storage.ts'
import { build, type Tag } from '../src/skills.ts'
import { describe, definition } from '../src/descriptions.ts'
import { tags } from '../src/catalog.ts'
import { lookup } from '../src/rules/library.ts'

test('SRD 33 · all playable bindings link to the published library, names summarize exact distances and limits', () => {
  for (const [label, t] of Object.entries(tags)) {
    assert.ok(lookup(t.id))
    assert.ok(definition(label).text)
  }
  const k = build('Ice', 100, [
    'Action',
    '3',
    'Attack',
    'Cold',
    '1',
    'Lucky',
    'Hinder Attack',
    'Cooldown 1',
  ])
  assert.deepEqual(k.list, [
    'Action',
    'Attack',
    'Cold',
    'Hinder Attack',
    'Lucky',
    'Cooldown 1',
    '1',
    '3',
  ])
  assert.equal(k.total, 50)
  const text = describe(k)
  for (const word of [
    'Cold Damage',
    '1 Combat Zone away',
    '3 Combat Zones away',
    'Hinder Attack',
    'Advantage',
    'once per round',
  ])
    assert.ok(text.includes(word), text)
  assert.doesNotMatch(text, /2 Combat Zones/)
  for (const invalid of [
    ['Cooldown 1', 'Cooldown 2'],
    ['0 Charges'],
    ['11 Charges'],
    ['1 Charges'],
    ['Lucky', 'Unlucky'],
  ]) {
    assert.throws(() => build('Invalid', 100, ['Action', 'Attack', 'Cold', '0', ...(invalid as Tag[])]))
  }
})

test('SRD Skill Costs and Restriction Tags · uses are per Skill even with a Critical AP waiver', () => {
  for (const cooldown of ['Cooldown 1', 'Cooldown 2'] as const) {
    const s = replay(175, ['zone1', 'zone4'], 2)
    s.actors[0].zone = 4
    s.builds!.rowan.attacks[0] = build('Test', 100, ['Action', 'Attack', 'Fire', '0', cooldown])
    const rolled = step(s, 'use:0:0:1:0')
    assert.equal(rolled.phase, 'critical')
    const next = step(rolled, 'free')
    assert.equal(next.actors[0].ap, s.actors[0].ap)
    assert.equal(next.actors[1].damage, rolled.pending!.attack.degrees)
    assert.ok(!legal(next).includes('use:0:0:1:0'))
    assert.throws(() => step(next, 'use:0:0:1:0'))
    next.round++
    assert.equal(!!restriction(next, 0, 0, 1), cooldown === 'Cooldown 2')
    next.round++
    assert.equal(restriction(next, 0, 0, 1), undefined)
  }
})
test('R13 and Independent Skills · a failed roll still consumes the acting Skill’s Charges across AP pools', () => {
  const s = replay(7, ['zone2', 'zone4'], 0)
  s.builds!.allies.cog!.attacks[0] = build('Spark', 10, ['Action', 'Attack', 'Fire', '0', '6 Charges'])
  s.party.cog!.unit.uses[0] = { round: 3, count: 5 }
  const next = step(s, 'use:cog:0:cog:0')
  assert.equal(next.actors[0].ap, 1)
  assert.equal(next.party.cog!.unit.ap, 1)
  assert.equal(next.party.cog!.unit.damage, 0)
  assert.equal(next.party.cog!.unit.uses[0].count, 6)
  assert.equal(next.actors[0].uses[0], undefined)
  assert.ok(!legal(next).some((c) => c.startsWith('use:cog:')))
  assert.ok(legal(next).includes('use:0:0:0:0'))
})
test('SRD Restrictions · reevaluate the correct Damage Value at declaration', () => {
  const s = replay(175, ['zone1', 'zone4'], 2)
  for (const t of [
    'If Wounded',
    'If Target Wounded',
    'If Not Wounded',
    'If Target Not Wounded',
  ] as const) {
    s.builds!.rowan.attacks[0] = build('Test', 100, [
      'Action',
      'Attack',
      'Fire',
      '0',
      '1',
      '2',
      '3',
      '4',
      t,
    ])
    for (const damage of [0, 1]) {
      s.actors[0].damage = damage
      s.actors[1].damage = 1 - damage
      const allowed = !!(t.includes('Target') ? 1 - damage : damage) !== t.includes('Not')
      assert.equal(legal(s).includes('use:0:0:1:0'), allowed)
    }
  }
})
test('SRD Banes & Boons · [Bolster], Static Magnitude, [Recover] and [Remove X] apply only to the intended effects', () => {
  const s = replay(23, ['zone4', 'zone5'], 2)
  const k = s.builds!.rowan
  const guard = k.defend
  const stat = k.passive!.magnitude
  assert.equal(adjustedTotal(s, 0, guard), guard.total + stat)
  const cmd = 'use:0:0:0:3'
  k.bolster = build('Test', 100, ['Action', 'Bolster', 'Boost Attack', 'Self'])
  const boosted = step(s, cmd)
  const a = boosted.actors[0]
  const m = a.conditions.find((c) => c.x === 'Attack')!.magnitude
  assert.ok(m > 0)
  assert.equal(adjustedTotal(boosted, 0, k.attacks[0]), k.attacks[0].total + m)
  assert.equal(adjustedTotal(boosted, 0, guard), guard.total + stat)
  s.actors[0].damage = 12
  k.bolster = build('Heal', 100, ['Action', 'Recover', 'Self'])
  assert.ok(step(s, cmd).actors[0].damage < 12)
  k.bolster = build('Clear', 100, ['Action', 'Remove Hinder Attack', 'Self'])
  s.actors[0].conditions.push({ kind: 'Bane', label: 'Hinder X', x: 'Attack', magnitude: 2 })
  assert.equal(adjustedTotal(step(s, cmd), 0, k.attacks[0]), k.attacks[0].total)
})
test('SRD Reaction Skills · Oppose resolves first, late Oppose cannot retroactively change Defend', () => {
  let s = start(34, 2)
  while (s.commands.length < 21) s = step(s, ai(s))
  assert.equal(s.phase, 'counter')
  assert.deepEqual(readSave(serialize(s)), s)
  const before = s.actors[1].damage
  const opposed = step(s, 'oppose')
  assert.equal(opposed.actors[1].damage - before, 14)
  const late = step(s, 'pass')
  assert.equal(late.phase, 'counterLate')
  assert.deepEqual(readSave(serialize(late)), late)
  assert.equal(step(late, 'oppose').actors[1].damage, step(late, 'pass').actors[1].damage)
  assert.ok(step(late, 'pass').actors[1].damage < opposed.actors[1].damage)
  assert.ok(!legal(opposed).includes('oppose'))
})
test('Revision 4 preserves generated drafts and migrates a fixed deployment into purchased Independent Skills', () => {
  const old = start(7, 0, [], 'bellwater-1')
  const save = { ...JSON.parse(serialize(old)), revision: 4 }
  const restored = readSave(JSON.stringify(save))
  assert.deepEqual(restored, old)
  assert.deepEqual(readSave(serialize(restored)), old)
  const data = {
    ...JSON.parse(serialize(start(175))),
    revision: 4,
    commands: ['toggle:glim', 'withdraw', 'toggle:cog', 'zone3', 'zone4'],
  }
  const fixed = readSave(JSON.stringify(data))
  assert.equal(fixed.party.glim!.deployed, false)
  assert.equal(fixed.party.cog!.deployed, true)
  assert.deepEqual(readSave(serialize(fixed)), fixed)
  assert.ok(!legal(start(175)).some((c) => /^(bring|toggle)/.test(c)))
})
test('Historical Stunts can be replayed but cannot be declared', () => {
  const s = replay(175, ['zone1', 'zone4'], 2)
  assert.ok(!legal(s).includes('use:0:0:1:0'))
  assert.ok(!legal(s).includes('stunt:0:0:1:0:Lucky'))
  assert.throws(() => step(s, 'stunt:0:0:1:0:Any'))
  const t = readSave(
    JSON.stringify({
      ...JSON.parse(serialize(s)),
      revision: 5,
      commands: [...s.commands, 'stunt:0:0:1:0:Any'],
    })
  )
  assert.ok(t.events.some((e) => e.text.includes('Dusk Arc · -5 − 11')))
  assert.equal(t.actors[0].ap, s.actors[0].ap - 2)
  assert.equal(t.builds!.rowan.attacks[0].total, 30)
  assert.deepEqual(readSave(serialize(t)), t)
})

test('R03, R09, R14 · Health and Stamina change thresholds, preserving Defeat until recovery', () => {
  const a = start(7).actors[0]
  a.damage = 115
  a.ap = 4
  a.conditions.push({ kind: 'Bane', label: 'Hinder', magnitude: 10 })
  updateThreshold(a)
  assert.equal(threshold(a), 105)
  assert.equal(retention(a), 5)
  assert.equal(a.ap, 0)
  assert.equal(a.damage, 105)
  assert.ok(defeated(a))
  a.conditions = [{ kind: 'Boon', label: 'Boost', magnitude: 10 }]
  updateThreshold(a)
  assert.equal(threshold(a), 165)
  assert.equal(retention(a), 7)
  assert.ok(defeated(a))
  a.conditions = [{ kind: 'Bane', label: 'Hinder', magnitude: 100 }]
  updateThreshold(a)
  assert.equal(threshold(a), 0)
  assert.equal(retention(a), 0)
  assert.equal(a.damage, 0)
  assert.ok(defeated(a))
  a.conditions = []
  updateThreshold(a)
  assert.ok(!defeated(a))
})
