import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nameKey, skillName } from '../src/naming.ts'
import {
  dungeonName,
  enemyName,
  equipmentName,
  placeName,
  landscapes,
  type Landscape,
} from '../src/settingNames.ts'
import { generate, rolledSkills, choices } from '../src/generation.ts'
import { build, damages, type Tag } from '../src/skills.ts'

test('Names follow the actual effect, preserve capitalization and resolve local collisions', () => {
  const used = new Set<string>()
  const label = (tags: string[]) => skillName(55, 'same', tags, 'Moon Orchard', used)
  const frost = ['Action', 'Attack', 'Cold', 'Immobile']
  const first = label(frost)
  assert.match(first, /^(Frost|Winter|Rime|Glacier) (Snare|Fetters|Bind|Cage)$/)
  assert.notEqual(first, label(frost))
  assert.match(label(['Action', 'Move', 'Self']), / (Step|Stride|Waltz|Skip)$/)
  assert.match(label(['Action', 'Recover', 'Self']), / (Mending|Remedy|Renewal|Balm)$/)
  assert.equal(nameKey('Bell-Water'), nameKey('BELL WATER'))
  assert.throws(() => label(['Unmapped']), /vocabulary/)
  assert.equal(skillName(55, 'same', frost, 'Moon Orchard', new Set()), first)
  for (const choice of choices) {
    const g = generate(133, choice)
    const names = [g.rowan, ...Object.values(g.allies)]
      .flatMap((k) => [...rolledSkills(k), ...(k.passive ? [k.passive] : [])])
      .map((s) => nameKey(s.name))
    assert.equal(new Set(names).size, names.length)
  }
})

test('The appearance, known Skill, equipment form and actual site constrain the name', () => {
  assert.equal(enemyName(3, 'frog', 'Lantern Frog', []), 'Lantern Frog')
  assert.equal(enemyName(3, 'frog', 'Lantern Frog', ['Defend']), 'Guardian Lantern Frog')
  assert.match(
    enemyName(3, 'frog', 'Lantern Frog', ['Fire']),
    /^(Cinder|Ember|Flame|Wildfire) Lantern Frog$/
  )
  assert.equal(
    equipmentName(3, 'charm', 'Brooch', ['Transferable', 'No Improvement', 'Recover'], 'Bellwater'),
    'Bellwater Mending Brooch'
  )
  assert.throws(() => equipmentName(3, 'charm', 'Ring', ['Fire']), /equipment/)
  const town = { motifs: ['Bell'], features: ['water', 'port'] }
  assert.equal(placeName(7, 'town', 'river', town), 'Bellwater')
  assert.throws(() => placeName(7, 'town', 'desert', town), /place vocabulary/)
  assert.equal(dungeonName('Bellwater', 'Belfry', 'Flooded'), 'The Flooded Belfry of Bellwater')
  assert.equal(dungeonName('Bellwater', 'Belfry'), 'Bellwater Belfry')
})

// Measure rendered, normalized strings in the extended setting grammar. These
// origins are hypothetical schools and must exist in the world to be used in play.
test('At least 200,000 distinct regional Skill names from validated Tag combinations', () => {
  const origins = new Set<string>()
  for (const land of Object.keys(landscapes) as Landscape[])
    for (let seed = 0; seed < 1200; seed++) origins.add(placeName(seed, 'town', land))
  const variants: Tag[] = [
    'Blind',
    'Immobile',
    'Hinder Attack',
    'Hinder Defend',
    'Misfortune Attack',
    'Misfortune Defend',
  ]
  const skills = damages.flatMap((d) => [
    build('Sample', 100, ['Action', 'Attack', d, '0', '1']),
    ...variants.map((b) => build('Sample', 100, ['Action', 'Attack', d, b, '0', '1'])),
  ])
  const names = new Set<string>(),
    bases = new Set<string>()
  for (const origin of origins)
    for (const k of skills)
      for (let seed = 1; seed <= 8; seed++) {
        const name = skillName(seed, 'school/' + origin, k.list, 'Glass Tide', new Set(), origin)
        names.add(nameKey(name))
        bases.add(nameKey(name.slice(origin.length)))
      }
  console.log({
    origins: origins.size,
    profiles: skills.length,
    baseNames: bases.size,
    regionalNames: names.size,
  })
  assert.ok(bases.size >= 1000)
  assert.ok(names.size >= 200000)
})
