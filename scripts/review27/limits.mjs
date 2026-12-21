// SRD Basics, Initiative, Trigger Events, Damage & Defeat, Banes & Boons,
// Skill Advancement. Integer boundaries, plus deliberately outsize totals.
import assert from 'node:assert/strict'
import { initiativeScore, resolveRoll, staminaActionPoints } from '../../src/dice.ts'
import { compile } from '../../src/rules/construction.ts'
import { degrees } from '../../src/rules/events.ts'
import { resolveEffect } from '../../src/rules/effects.ts'
import { active, apply } from '../../src/rules/conditions.ts'
import { training, improvementGain } from '../../src/rules/advancement.ts'
import { unit } from '../../src/rules/runtime.ts'
import { endTurn } from '../../src/rules/rounds.ts'
import { decision } from '../../src/encounters/decisions.ts'
import { canFlee, combat, finished, stepCombat } from '../../src/rules/combat.ts'
import { party, settleFight } from '../../src/rules/party.ts'
import { fixture } from './fixtures.mjs'

export function math() {
  let rolls = 0
  for (const total of [
    0, 1, 24, 25, 26, 99, 100, 101, 175, 200, 225, 238, 250, 275, 288, 300, 301, 500, 1000, 10000,
  ]) {
    for (let die = 1; die <= 100; die++)
      for (const mode of ['ordinary', 'advantage', 'disadvantage']) {
        const reverse =
          die === 100 ? 100 : Number(String(die).padStart(2, '0').split('').reverse().join(''))
        const expected =
          mode === 'ordinary'
            ? die
            : mode === 'advantage'
              ? Math.min(die, reverse)
              : Math.max(die, reverse)
        const crit = [11, 22, 33, 44, 55, 66, 77, 88, 99, 100].includes(die)
        const roll = resolveRoll(die, total, mode)
        const delta = total - expected
        assert.deepEqual(roll, { degrees: delta, critical: crit, used: expected })
        assert.equal(initiativeScore(roll), delta * (crit ? 2 : 1))
        const { success, final } = degrees(delta, crit, [], 0, [])
        assert.equal(success, delta >= 0)
        assert.equal(
          staminaActionPoints(success, crit, final),
          delta < 0 ? 2 : 2 + Number(crit) + Math.floor((24 + delta) / 25)
        )
        if (mode === 'ordinary')
          assert.equal(improvementGain(total, die), (die <= total ? 2 : 4) + Number(crit))
        rolls++
      }
  }
  let cases = 0
  for (const n of [
    1, 24, 25, 26, 99, 100, 199, 200, 225, 238, 250, 275, 288, 300, 301, 500, 1000, 10000,
  ]) {
    const base = {
      id: 'player',
      allied: true,
      zone: 1,
      conditions: [],
      damage: 0,
      threshold: 1,
      defeated: false,
    }
    const skills = ['Health', 'Stamina'].map((k) => compile(k, n, [{ id: 'function.universal' }]))
    const u = unit(base, n + 100, skills)
    assert.equal(u.threshold, 3 * n)
    endTurn([u], u)
    assert.equal(u.ap, Math.floor((n + 9) / 10))
    const strike = (initial, kind) =>
      resolveEffect(
        u,
        { kind, label: 'Fire' },
        { initial, critical: false, support: [], opposition: [], own: false, tags: [] }
      )
    strike(3 * n - 1, 'Damage')
    assert(!u.defeated && u.damage === u.threshold - 1)
    strike(2 * n, 'Damage')
    assert(u.defeated && u.damage === u.threshold)
    strike(4 * n, 'Recover')
    assert(!u.defeated && u.damage === 0)
    const r = {
      initial: 2 * n + 1,
      critical: false,
      opposition: [n, -n],
      support: [n, 0],
      own: true,
      tags: [],
    }
    const e = { kind: 'Boon', condition: { kind: 'Boon', label: 'Boost', magnitude: 0 } }
    assert.equal(resolveEffect(u, e, r).final, 2 * n + 1)
    const mag = Math.floor((2 * n + 5) / 5)
    assert.equal(active(u.conditions)[0].magnitude, mag)
    apply(u.conditions, { ...e.condition, magnitude: mag }, true)
    assert.equal(active(u.conditions)[0].magnitude, 2 * mag)
    assert.equal(degrees(n, true, [2 * n], 0, []).final, 0)
    assert.equal(degrees(-n, true, [], 2 * n, []).success, false)
    assert.equal(degrees(n, false, [], 0, ['Weak']).final, Math.floor((n + 1) / 2))
    assert.equal(degrees(n, false, [], 0, ['Minimal']).final, 1)
    const passive = compile('Edge', 100 + n, [{ id: 'function.passive' }, { id: 'boon.boost' }])
    assert.equal(passive.magnitude * 5 + passive.remainder + passive.cost, passive.points)
    assert(passive.remainder >= 0 && passive.remainder < 5)
    cases++
  }
  assert.deepEqual([199, 200, 249, 250, 299, 300].map(training), [50, 250, 250, 1250, 1250, 6250])
  assert.throws(() => initiativeScore({ degrees: Number.MAX_SAFE_INTEGER, critical: true }), /range/)
  return { rolls, cases }
}

// A deliberately nonlethal encounter isolates indefinite turns from legal
// deadlocks. Only the Universal Skills are present, so neither side can hit.
export function idle(rounds = 100) {
  const player = { ...fixture(0, 300), skills: [] }
  const p = party(player, 27)
  let c = combat({ seed: 27, player, enemies: [{ id: 'enemy0', build: player }] }, p.field)
  let prompts = 0,
    commands = 0
  while (prompts < rounds) {
    assert(!finished(c) && ++commands < rounds * 100)
    const d = decision(c)
    if (d.title === 'Your Turn') {
      assert(canFlee(c))
      assert.equal(c.state.field[0].damage, 0)
      prompts++
      if (prompts === rounds) break
    }
    const cmd = d.auto ?? d.options.find((o) => o.cmd.type === 'end')?.cmd ?? d.options[0].cmd
    c = stepCombat(c, cmd)
  }
  const out = settleFight(p, c, 'flee').party
  assert.equal(out.wealth, p.wealth)
  assert.equal(out.field[0].ap, 0)
  assert.deepEqual(out.build, player)
  return { prompts, commands, round: c.state.time.round }
}
if (import.meta.main) console.log(math(), idle())
