import test from 'node:test'
import assert from 'node:assert/strict'
import { forms } from '../src/encounters/cast.ts'
import { picked } from '../src/encounters/removals.ts'
import { decision, member } from '../src/encounters/decisions.ts'
import { expedition, kinds, type Contract } from '../src/encounters/generate.ts'
import { exportRun, importRun, play, slot, startContract, type Run } from '../src/encounters/run.ts'
import { budget } from '../src/rules/creation.ts'
import { funding } from '../src/rules/packages.ts'
import { stepCombat } from '../src/rules/combat.ts'
import { compile } from '../src/rules/construction.ts'
import { encounter } from '../src/rules/encounter.ts'
import { choose } from '../src/rules/simulation.ts'
import { unit } from '../src/rules/runtime.ts'

test('Crawl Remove ruling · playtest offers a clean target immediately and on voluntary release', () => {
  const c = startContract({ seed: 7, kind: 'Skirmish', choice: 1 }).combat
  const attack = [
    'function.action',
    'effect.attack',
    'damage.fire',
    'effect.remove-boon',
    'range.any',
  ].map((id) => ({ id }))
  const purchases = [
    compile('Siphon', 100, [...attack, { id: 'unique.delay' }]),
    compile('Purge', 100, [...attack, { id: 'unique.explosive-n', n: 1 }]),
    compile('Clear', 100, [
      { id: 'function.action' },
      { id: 'effect.remove-bane' },
      { id: 'range.self' },
    ]),
  ]
  const [player, enemy] = ['player', 'enemy0'].map((id) =>
    unit(
      {
        id,
        zone: 1,
        damage: 0,
        threshold: 200,
        allied: id === 'player',
        conditions: [],
        defeated: false,
      },
      3,
      purchases
    )
  )
  c.state = encounter([player, enemy], { active: 'player', round: 2, turn: 1 }, 27)
  c.stage = 'turn'
  const options = decision(c).options
  assert.ok(
    options.some(
      (o) =>
        o.skill?.name === 'Siphon' &&
        o.target === enemy.id &&
        o.cmd.type === 'use' &&
        !o.cmd.choice.delayUntil
    )
  )
  // The policy can still attack. It has no reason to spend AP on an empty cleanse.
  assert.equal(choose(c, player, enemy, false)?.name, 'Siphon')
  const hold = options.find(
    (o) =>
      o.cmd.type === 'use' && o.cmd.choice.deferTargets && o.cmd.choice.delayUntil?.type === 'indefinite'
  )
  assert.ok(hold)
  let held = stepCombat(c, hold.cmd)
  if (held.critical)
    held = stepCombat(held, {
      type: 'critical',
      effect: held.critical.roll.degrees >= 0 ? 'double' : 'own',
    })
  member(held, enemy.id).conditions.push({ kind: 'Boon', label: 'Boost', magnitude: 6 })
  const staged = decision(held).options.filter((o) => o.cmd.type === 'release' && o.target === enemy.id)
  assert.equal(staged.length, 1)
  assert.equal(staged[0].removals?.[0].name, 'Boost')
  const releases = decision(held, false, true).options.filter(
    (o) => o.cmd.type === 'release' && o.target === enemy.id
  )
  assert.equal(releases.length, 2)
  assert.ok(releases[0].label.includes('Boost'))
  const release = releases
    .filter((o) => o.label.includes('Skip optional Remove'))
    .find((o) => o.cmd.type === 'release' && o.target === enemy.id)
  assert.ok(release)
  assert.deepEqual(picked(staged, 0).cmd, release.cmd)
  const next = stepCombat(held, release.cmd)
  assert.equal(next.state.skills.length, 0)
  assert.deepEqual(
    next.state.stack.at(-1)?.event.effects.map((e) => e.kind),
    ['Damage']
  )
  assert.equal(next.state.rng, held.state.rng)
  assert.equal(member(next, player.id).ap, member(held, player.id).ap)

  // Mixed area: one bare recipient and one with an optional selection.
  enemy.conditions.push({ kind: 'Boon', label: 'Boost', magnitude: 6 })
  const current = decision(c).options
  const index = current.findIndex(
    (o) => o.skill?.name === 'Purge' && o.cmd.type === 'use' && o.cmd.choice.includeSelf
  )
  assert.deepEqual(current[index].removals, [{ target: 'enemy0', kind: 'Boon', name: 'Boost' }])
  const purge = picked(current, { index, remove: [0] }).cmd
  assert.ok(purge.type === 'use')
  assert.deepEqual(purge.choice.remove?.enemy0, [{ kind: 'Boon', name: 'Boost' }])
  stepCombat(c, purge)
  const skip = picked(current, { index, remove: [] }).cmd
  assert.ok(skip.type === 'use')
  assert.equal(skip.choice.remove, undefined)
  stepCombat(c, skip)
})

test('SRD 33 Enemy Rules and R01 · each draft faces the same fully funded group', () => {
  for (const seed of [0, 3, 14, 133, 0xffffffff])
    for (const kind of kinds) {
      const spec = expedition({ seed, kind, choice: 0 })
      for (const choice of [1, 2] as const) {
        const other = expedition({ seed, kind, choice })
        assert.deepEqual(other.enemies, spec.enemies)
        assert.deepEqual(other.objectives, spec.objectives)
      }
      assert.equal(spec.player.skills.length, 6)
      assert.ok(spec.player.skills.every((p) => p.points === 100 && p.fn !== 'Flaw'))
      for (const [i, { build }] of spec.enemies.entries()) {
        const tier = spec.tiers[i]
        const fp = build.skills.filter((p) => p.fn === 'Flaw').reduce((n, p) => n + p.points, 0)
        assert.equal(fp, budget(tier).flaws)
        const { left } = funding(tier, build)
        assert.equal(left.general + left.earned, 0)
        assert.ok(!build.skills.some((p) => p.fn === 'Expertise'))
        assert.equal(new Set(build.skills.map((p) => p.name)).size, build.skills.length)
      }
    }
})

test('Crawl · logical families and evolution variants stay independent of draft choice', () => {
  const bases = forms.filter((f) => !f.variant)
  assert.equal(new Set(bases.map((f) => f.family)).size, 12)
  assert.deepEqual(
    ['shared', 'enemy', 'independent'].map((pool) => bases.filter((f) => f.pool === pool).length),
    [6, 2, 4]
  )
  assert.equal(forms.length, 15)
  for (const f of forms.filter((f) => f.variant))
    assert.ok(bases.some((b) => b.family === f.family && b.pool === f.pool))
  for (const kind of kinds) {
    const a = startContract({ kind, seed: 133, choice: 0 })
    const b = startContract({ kind, seed: 133, choice: 1 })
    for (const id of Object.keys(a.tiers)) {
      assert.deepEqual(a.cast[id], b.cast[id])
      assert.notEqual(a.cast[id].form.pool, 'independent')
      assert.equal(a.cast[id].form.family === 'golem', kind === 'Boss')
    }
    for (const u of a.combat.state.field.filter((u) => u.owner))
      assert.notEqual(a.cast[u.id].form.pool, 'enemy')
    assert.equal(
      new Set(Object.values(a.cast).map((v) => v.form.family)).size,
      a.combat.state.field.length
    )
  }
})
function deploy(spec: Contract, zone: number) {
  const r = startContract(spec)
  return play(
    r,
    r.next.options.findIndex((o) => o.cmd.type === 'deploy' && o.cmd.zone === zone)
  )
}
function replay(r: Run) {
  const restored = importRun(exportRun(r))
  assert.deepEqual(restored.combat, r.combat)
  assert.deepEqual(restored.next, r.next)
  assert.deepEqual(restored.log, r.log)
  return restored
}
test('Crawl produces no combat Objectives and rejects retired contracts', () => {
  for (const kind of kinds) {
    const run = startContract({ kind, seed: 14, choice: 1 })
    assert.deepEqual(run.combat.objectives, [])
    assert.ok(!run.next.options.some((o) => o.cmd.type === 'task'))
  }
  for (const kind of ['Beacon', 'Watch'])
    assert.throws(() =>
      importRun(JSON.stringify({ version: slot, kind, seed: 14, choice: 1, picks: [] }))
    )
})
test('SRD 33 Deployment, Independent Skills, Skill Costs · every displayed action is legal and previews leave dice intact', () => {
  const r = deploy({ seed: 81, kind: 'Patrol', choice: 0 }, 2)
  assert.equal(r.combat.state.field.filter((u) => u.owner).length, 1)
  assert.equal(r.combat.state.field.length, 5)
  const before = structuredClone(r.combat)
  for (const o of r.next.options) stepCombat(r.combat, o.cmd)
  assert.deepEqual(r.combat, before)
  replay(r)
})
function checkpoint(seed: number, picks: number[]) {
  return importRun(
    JSON.stringify({ version: 'encounters-v11', seed, kind: 'Skirmish', choice: 1, picks })
  )
}
test('SRD 33 Move, Reaction timing and Critical Success · pause on both sides of resolution and on a Critical', () => {
  const movement = checkpoint(10, [1, 4, 4, 1, 1, 1, 0, 0, 4, 2, 1, 0, 1, 0])
  assert.equal(movement.next.title, 'Move To')
  assert.equal(member(play(movement, 2).combat, 'player').zone, 3)
  const r = checkpoint(0, [1, 1, 1, 1, 1, 0])
  assert.equal(r.next.title, 'Reaction')
  assert.equal(r.next.options[0].label, 'Stop the Clock')
  // Stop the Clock has no eligible Bane here. Its remaining Defend
  // cannot oppose a settled event. The next prompt is a new attack.
  const next = replay(play(r, 1))
  assert.equal(next.next.title, 'Reaction')
  assert.ok(next.log.length > r.log.length)
  const counter = checkpoint(1, [1, 1, 1])
  assert.equal(replay(counter).next.title, 'After Resolution')
  assert.ok(counter.next.options[0].skill?.labels.includes('Bolster'))
  const critical = checkpoint(0, [1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 3, 1])
  assert.equal(critical.next.title, 'Critical Success')
  assert.equal(critical.next.options.length, 3)
  for (let i = 0; i < 3; i++) replay(play(critical, i))
})
test('Crawl Defeat ruling · preserve the pending Flaw, confirm Death, never auto-start another fight', () => {
  let r = checkpoint(0, [])
  while (r.next.title !== 'Death or Consequence') {
    assert(r.picks.length < 100)
    const os = r.next.options
    const wait = os.find((o) => o.cmd.type === 'pass') ?? os.find((o) => o.cmd.type === 'end') ?? os[0]
    r = play(r, os.indexOf(wait))
  }
  r = replay(r)
  assert.equal(r.next.title, 'Death or Consequence')
  assert.equal(play(play(r, 0), 1).combat.stage, 'dead')
  assert.deepEqual(play(play(r, 0), 0).combat.offer, r.combat.offer)
  const survived = replay(play(r, 1))
  assert.equal(survived.combat.stage, 'survived')
  assert.deepEqual(survived.combat.player.skills.at(-1), r.combat.offer)
  assert.throws(() => checkpoint(0, [999]))
  assert.throws(() => checkpoint(-1, []))
  assert.throws(() => importRun(exportRun(r).replace('encounters-v11', 'retired')))
})
