// Review only. Nothing here is imported by the playable release.
import assert from 'node:assert/strict'
import { generateSkill, stream } from '../../src/rules/construction.ts'
import { unit } from '../../src/rules/runtime.ts'
import { encounter, declare, pass, syncEnvironment, settleCompel } from '../../src/rules/encounter.ts'
import {
  rollEffects,
  adjustment,
  nameOf,
  move,
  startPulses,
  priorities,
} from '../../src/rules/conditions.ts'
import { removalPool } from '../../src/rules/resolution.ts'

const bane = (label, magnitude, x) => ({ kind: 'Bane', label, magnitude, x })
const boon = (label, magnitude, x) => ({ kind: 'Boon', label, magnitude, x })
const sample = (positions, interactable, ...effects) => ({
  zones: [...positions].map(Number),
  interactable,
  effects,
})
// Five Interactable entries remain here solely to reproduce the original engine checks.
const areas = {
  'Starlight Trap': sample('24', true, bane('Recurring X', 10, 'Radiant')),
  'Whispering Trap': sample('123', true, bane('Compel X', 5, 'Listen')),
  'Corrosive Trap': sample('15', true, bane('Recurring X', 5, 'Acid'), bane('Hinder', 5)),
  'Sticky Trap': sample('24', true, bane('Immobile', 1)),
  Tendrils: sample('1245', true, bane('Hinder X', 10, 'Action'), bane('Hinder X', 10, 'Reaction')),
  'Thick Canopy': sample('135', false, bane('Blind', 10), boon('Amplify X', 10, 'Hidden')),
  'Exposed Wires': sample('15', false, bane('Recurring X', 10, 'Electric')),
  'Healing Spring': sample('3', false, boon('Regenerate', 10)),
  'Hunting Ground': sample('12345', false, boon('Boost X', 10, 'Attack')),
  Labyrinth: sample('1245', false, bane('Compel X', 5, 'Lost')),
  'Thick Roots': sample('24', false, bane('Compel X', 5, 'Trip')),
}
const group = Object.entries(areas)
const positions = [1, 2, 3, 4, 5]
const time = { active: 'A', round: 1, turn: 1 }
const make = (name, ...required) =>
  generateSkill(7, { name, points: 160, required: ['function.action', 'range.any', ...required] })
const sweep = make('Sweep', 'effect.remove-bane')
const attack = make('Fire', 'effect.attack', 'damage.fire')
const fighter = (id, zone = 1) =>
  unit({ id, zone, damage: 0, threshold: 500, allied: id === 'A', conditions: [], defeated: false }, 6, [
    sweep,
    attack,
  ])
const labels = (cs) => cs.map((c) => [nameOf(c), c.magnitude])
let cases = 0
for (const [name, env] of group) {
  // Test every nonempty footprint, independently of which ones suit the design.
  for (let mask = 1; mask < 32; mask++) {
    const zones = positions.filter((z) => mask & (1 << (z - 1)))
    const a = fighter('A'),
      b = fighter('B', 5)
    const s = encounter([a, b], time, 5, { [name]: { ...env, zones } })
    for (const z of [...positions, 1]) {
      a.zone = z
      syncEnvironment(s)
      assert.deepEqual(labels(a.conditions), zones.includes(z) ? labels(env.effects) : [])
      assert.deepEqual(labels(b.conditions), zones.includes(5) ? labels(env.effects) : [])
      assert.deepEqual(removalPool(a.conditions, sweep.bindings), [])
      assert.equal(a.damage, 0)
      assert.equal(s.stack.length, 0)
    }
    cases++
  }
  // A source is distinct from its occupants. One use changes every covered column.
  const a = fighter('A', env.zones[0]),
    b = fighter('B', env.zones.at(-1))
  const s = encounter([a, b], time, 5, { [name]: structuredClone(env) })
  settleCompel(s)
  assert.equal(a.ap, env.effects[0].label === 'Compel X' ? 5 : 6)
  assert.throws(() => declare(s, 'A', 'Fire', { targets: [name] }))
  const selected = env.effects[0]
  const clean = () =>
    declare(s, 'A', 'Sweep', {
      targets: [name],
      remove: { [name]: [{ kind: selected.kind, name: nameOf(selected) }] },
      critical: 'double',
    })
  if (!env.interactable) assert.throws(clean)
  else {
    const roll = clean()
    assert(roll.degrees > 0)
    pass(s)
    pass(s)
    const remaining = structuredClone(env.effects)
    remaining[0].magnitude -= Math.ceil(roll.degrees / 5)
    const expected = labels(remaining.filter((c) => c.magnitude > 0))
    assert.deepEqual(labels(s.environments[name].effects), expected)
    assert.deepEqual(labels(a.conditions), expected)
    assert.deepEqual(labels(b.conditions), expected)
  }
}
const local = (name) =>
  encounter([fighter('A', areas[name].zones[0])], time, 9, { [name]: areas[name] }).field[0].conditions
const sticky = local('Sticky Trap')
assert.equal(move(sticky, 1), 0)
assert.equal(move(sticky, 1), 0)
assert.equal(move(sticky, 2), 1)
assert.equal(rollEffects(local('Thick Canopy'), ['Attack'], true).delta, -10)
assert.equal(adjustment(local('Thick Canopy'), 'Boon', 'Hidden', true), 10)
assert.equal(rollEffects(local('Hunting Ground'), ['Attack'], true).delta, 10)
for (const tag of ['Action', 'Reaction'])
  assert.equal(rollEffects(local('Tendrils'), [tag], true).delta, -10)
for (const [name, env] of group) {
  const c = env.effects[0]
  if (c.label === 'Compel X') assert.deepEqual(priorities(local(name), 'Compel X'), [c.x])
  if (c.label === 'Recurring X')
    assert.deepEqual(startPulses(local(name)), [{ effect: 'Damage', degrees: c.magnitude, x: c.x }])
}
assert.deepEqual(startPulses(local('Healing Spring')), [{ effect: 'Recover', degrees: 10 }])
console.log(
  group.length,
  'examples,',
  new Set(group.map(([, s]) => s.zones.join(''))).size,
  'authored layouts,',
  cases,
  'source and footprint combinations,',
  group.filter(([, s]) => s.interactable).length,
  'shared source removal checks'
)

// Illustrative pools only. Leave a legal clear deployment column after
// opponent placement. A global Boon is intentional. Draw once per encounter.
const pools = {
  Belfry: ['Mist', 'Healing Spring', 'Labyrinth'],
  Kiln: ['Mist', 'Exposed Wires', 'Healing Spring'],
  Hills: ['Thick Roots', 'Thick Canopy', 'Hunting Ground'],
  Riverside: ['Healing Spring', 'Thick Roots', 'Hunting Ground'],
}
function draw(seed, pool, blocked) {
  const random = stream((seed ^ 0x416bb047) >>> 0)
  const mist = sample(String(1 + random.draw(5)), false, bane('Blind', 5))
  const options = pool
    .map((name) => [name, name === 'Mist' ? mist : areas[name]])
    .filter(
      ([, area]) =>
        !area.effects.some((e) => e.kind === 'Bane') ||
        positions.some((z) => !blocked.includes(z) && !area.zones.includes(z))
    )
  return random.draw(4) === 0 || !options.length ? undefined : random.pick(options)
}
let draws = 0,
  clear = 0
const eligible = new Set(['Mist', ...group.filter(([, env]) => !env.interactable).map(([name]) => name)])
assert.equal(eligible.size, 7)
assert.deepEqual(new Set(Object.values(pools).flat()), eligible)
const seen = new Set()
for (const pool of Object.values(pools))
  for (let seed = 0; seed < 1000; seed++)
    for (let mask = 0; mask < 31; mask++) {
      const blocked = positions.filter((z) => mask & (1 << (z - 1)))
      const result = draw(seed, pool, blocked)
      assert.deepEqual(result, draw(seed, pool, blocked))
      draws++
      if (!result) {
        clear++
        continue
      }
      const [name, env] = result
      assert(!env.interactable)
      seen.add(name)
      if (env.effects.some((e) => e.kind === 'Bane'))
        assert(positions.some((z) => !blocked.includes(z) && !env.zones.includes(z)))
    }
assert.deepEqual(seen, new Set(Object.values(pools).flat()))
console.log(
  draws,
  'repeatable placement trials,',
  clear,
  'clear,',
  seen.size,
  'different sources, no forced Bane deployments'
)
