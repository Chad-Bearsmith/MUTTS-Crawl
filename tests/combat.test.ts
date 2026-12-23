import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  ai,
  controller,
  failure,
  finalDegrees,
  firstSide,
  legal,
  replay,
  retention,
  start,
  step,
  threshold,
  type Command,
  type State,
} from './duel.ts'
import { skills, build, flaws } from '../src/skills.ts'
import { serialize, readSave } from '../src/storage.ts'

test('SRD Example Skills at 100 BP, exact Range Tags, closed registry', () => {
  assert.deepEqual(
    Object.values(skills).map((k) => k.total),
    [70, 60, 80]
  )
  const variant = build(
    'Flare',
    100,
    skills.fire.list.filter((t) => t !== '1')
  )
  assert.equal(variant.total, 65)
  assert.deepEqual(variant.range, [0, 2])
  assert.throws(() => build('gap', 100, ['Action', 'Attack', '0']))
  assert.throws(() => build('repeat', 100, [...skills.fire.list, '1']))
  assert.throws(() => build('unknown', 100, ['Action', 'Attack', 'Fire', '5'] as never))
  assert.throws(() => build('Unfunded', 30, skills.strike.list))
  assert.throws(() => build('wrong function', 100, ['Reaction', 'Attack', 'Fire', '0']))
})
test('Initiative ties compare totals before a single seeded draw', () => {
  const [a, b] = start(7).actors
  assert.equal(a.initiative, b.initiative)
  let count = 0
  const draw = () => {
    count++
    return 0
  }
  assert.equal(firstSide(a, b, draw), 1)
  assert.equal(count, 0)
  assert.equal(firstSide(a, { ...b, stamina: a.stamina }, draw), 0)
  assert.equal(count, 1)
})
test('Deployment, Round 1, exact distances and Action Point Threshold', () => {
  const s = step(start(7), 'zone4')
  assert.throws(() => step(s, 'zone4'))
  assert.equal(s.actors[1].ap, 0)
  const t = step(s, 'zone1')
  assert.equal(s.round, 0)
  assert.equal(t.round, 1)
  const snapshot = structuredClone(t)
  assert.throws(() => step(t, 'fire'))
  assert.deepEqual(snapshot, t)
  const u = step(t, 'left')
  assert.equal(u.actors[1].ap, t.actors[1].ap - 1)
  assert.ok(legal(u).includes('fire'))
  u.actors[1].ap = 15
  assert.equal(step(u, 'end').actors[1].ap, retention(u.actors[1]))
})
test('SRD Final Degrees, failed opposition, Critical Success floor and zero', () => {
  assert.equal(finalDegrees(15, -6, false), 15)
  assert.equal(finalDegrees(15, 15, false), 0)
  assert.equal(finalDegrees(15, 30, false), -15)
  assert.equal(finalDegrees(15, 30, true), 0)
  assert.equal(finalDegrees(-5, 30, true), -35)
})
test('Skill Costs and designer ruling for unspecified Critical Failure', () => {
  assert.deepEqual([2, 1, 0].map(failure), ['ap', 'ap', 'disadvantage'])
  const s = replay(1, ['zone4', 'zone2'])
  assert.equal(s.actors[1].ap, 3)
  for (const ap of [1, 2, 3]) {
    s.actors[1].ap = ap
    const after = step(s, 'fire').actors[1]
    assert.equal(after.ap, Math.max(0, ap - 2))
    assert.equal(after.mode, ap === 1 ? -1 : 0)
  }
  s.actors[1].ap = 0
  assert.throws(() => step(s, 'fire'))
})
function findCritical() {
  for (let seed = 1; seed < 500; seed++) {
    const s = step(step(start(seed), 'zone2'), 'zone4')
    if (step(s, 'fire').phase === 'critical') return s
  }
  throw Error('No Critical found')
}
test('Critical Success can waive AP only after an affordable declaration', () => {
  const s = findCritical(),
    i = s.turn
  s.actors[i].ap = 0
  assert.throws(() => step(s, 'fire'))
  s.actors[i].ap = 1
  const c = step(s, 'fire')
  assert.equal(c.actors[i].ap, 1)
  assert.equal(step(c, 'free').actors[i].ap, 1)
  assert.equal(step(c, 'flair').actors[i].mode, 1)
  assert.equal(step(c, 'double').actors[i].ap, 0)
})
test('Reaction windows, late Defend cannot undo Damage, Reactive excludes self', () => {
  const s = replay(7, ['zone4', 'zone2', 'fire', 'end', 'fire'])
  assert.equal(s.phase, 'react')
  const guarded = step(s, 'defend')
  assert.equal(guarded.actors[1].damage, 0)
  assert.equal(guarded.phase, 'turn')
  assert.throws(() => step(guarded, 'defend'))
  const passed = step(s, 'pass')
  assert.equal(passed.phase, 'late')
  assert.equal(passed.actors[1].damage, 19)
  const late = step(passed, 'defend')
  assert.equal(late.actors[1].damage, 19)
  assert.equal(late.actors[1].ap, 0)
  assert.equal(late.phase, 'turn')
  assert.equal(step(guarded, 'selfFire').phase, 'turn')
})
test('Death or Consequence persists across reload, terminal choice, no extra BP', () => {
  let s = start(4)
  while (s.phase !== 'defeat' && s.commands.length < 200) s = step(s, ai(s))
  assert.deepEqual(readSave(serialize(s)), s)
  assert.ok(flaws[s.offer!])
  const t = step(s, 'accept')
  assert.equal(t.flaw, s.offer)
  assert.equal(t.actors[0].damage, threshold(t.actors[0]))
  assert.equal(t.actors[0].ap, 0)
  assert.deepEqual(legal(t), [])
  assert.throws(() => step(t, 'accept'))
  assert.equal(step(s, 'death').phase, 'dead')
  assert.throws(() => readSave('{"format":2}'))
  assert.throws(() => readSave(serialize({ ...s, commands: ['zone3'] })))
})
test('1,000 AI duels terminate and replay exactly with legal AP and Damage Values', () => {
  let wins = 0,
    max = 0
  for (let seed = 0; seed < 1000; seed++) {
    let s: State = start(seed)
    const trace: Command[] = []
    while (legal(s).length) {
      assert.ok(trace.length < 300, 'stall at seed ' + seed)
      const cmd = ai(s)
      assert.ok(legal(s).includes(cmd), 'bad choice at seed ' + seed)
      trace.push(cmd)
      const active = controller(s)
      s = step(s, cmd)
      for (const a of s.actors) {
        assert.ok(a.ap >= 0 && a.damage >= 0 && a.damage <= threshold(a), 'seed ' + seed)
        assert.equal(a.marks.length, new Set(a.marks).size)
      }
      if (cmd === 'end') assert.ok(s.actors[active].ap <= retention(s.actors[active]))
    }
    if (s.phase === 'won') wins++
    else assert.equal(s.phase, 'survived')
    assert.deepEqual(s, replay(seed, trace))
    max = Math.max(max, trace.length)
  }
  console.log({ wins, defeats: 1000 - wins, longestTrace: max })
})
