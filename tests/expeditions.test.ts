import test from 'node:test'
import assert from 'node:assert/strict'
import { forms } from '../src/encounters/cast.ts'
import { member } from '../src/encounters/decisions.ts'
import { expedition, kinds, type Contract } from '../src/encounters/generate.ts'
import { exportRun, importRun, play, slot, startContract, type Run } from '../src/encounters/run.ts'
import { budget } from '../src/rules/creation.ts'
import { funding } from '../src/rules/packages.ts'
import { stepCombat } from '../src/rules/combat.ts'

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

test('Bellwater pilot · distinct pools, three more drawings, three palettes and independent cosmetics', () => {
  const bases = forms.filter((f) => !f.variant)
  assert.equal(new Set(bases.map((f) => f.family)).size, 12)
  assert.deepEqual(
    ['shared', 'enemy', 'independent'].map((pool) => bases.filter((f) => f.pool === pool).length),
    [6, 2, 4]
  )
  assert.equal(forms.length, 15)
  assert.ok(forms.every((f) => new Set(f.hues).size === 3))
  assert.deepEqual(
    forms.flatMap((f) => f.cell ?? []),
    Array.from({ length: 11 }, (_, i) => i)
  )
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
test('SRD 33 Objectives and Independent Skills · finish the Beacon with separate AP pools', () => {
  const r = deploy({ kind: 'Beacon', seed: 14, choice: 1 }, 3)
  const tasks = r.next.options.filter((o) => o.cmd.type === 'task')
  assert.equal(tasks.length, 2)
  const child = r.combat.state.field.find((u) => u.owner)!
  assert.equal(child.ap, 1)
  const next = play(r, r.next.options.indexOf(tasks[1]))
  assert.equal(next.combat.objectives[0].progress, 1)
  assert.equal(member(next.combat, child.id).ap, 0)
  assert.equal(member(next.combat, 'player').ap, member(r.combat, 'player').ap)
  const done = play(
    replay(next),
    next.next.options.findIndex((o) => o.cmd.type === 'task')
  )
  assert.equal(done.combat.stage, 'objective')
  assert.equal(replay(done).next.options.length, 0)
  assert.throws(() => play(done, 0))
})
test('SRD 33 Deployment, Independent Skills, Skill Costs · every displayed action is legal and previews leave dice intact', () => {
  const r = deploy({ seed: 133, kind: 'Patrol', choice: 0 }, 2)
  assert.equal(r.combat.state.field.filter((u) => u.owner).length, 2)
  assert.equal(r.combat.state.field.length, 6)
  const before = structuredClone(r.combat)
  for (const o of r.next.options) stepCombat(r.combat, o.cmd)
  assert.deepEqual(r.combat, before)
  replay(r)
})
function checkpoint(seed: number, picks: number[]) {
  return importRun(JSON.stringify({ version: slot, seed, kind: 'Skirmish', choice: 1, picks }))
}
test('SRD 33 Move, Reaction timing and Critical Success · pause on both sides of resolution and on a Critical', () => {
  const movement = checkpoint(0, [0, 3])
  assert.equal(movement.next.title, 'Move To')
  assert.equal(member(play(movement, 2).combat, 'player').zone, 3)
  const r = checkpoint(0, [0, 3, 0, 1, 1, 1, 0])
  assert.equal(r.next.title, 'Reaction')
  assert.equal(r.next.options[0].label, 'Reed Guard')
  assert.equal(replay(play(r, 1)).next.title, 'After Resolution')
  const critical = checkpoint(8, [0, 1, 1, 1, 1])
  assert.equal(critical.next.title, 'Critical Success')
  assert.equal(critical.next.options.length, 3)
  for (let i = 0; i < 3; i++) replay(play(critical, i))
})
test('Crawl Defeat ruling · preserve the pending Flaw, confirm Death, never auto-start another fight', () => {
  const r = checkpoint(28, [0, 1, 1, 0])
  assert.equal(r.next.title, 'Death or Consequence')
  assert.equal(play(play(r, 0), 1).combat.stage, 'dead')
  assert.deepEqual(play(play(r, 0), 0).combat.offer, r.combat.offer)
  const survived = replay(play(r, 1))
  assert.equal(survived.combat.stage, 'survived')
  assert.deepEqual(survived.combat.player.skills.at(-1), r.combat.offer)
  assert.throws(() => checkpoint(0, [999]))
  assert.throws(() => checkpoint(-1, []))
  assert.throws(() => importRun(exportRun(r).replace(slot, 'retired')))
})
