// SRD Trigger Events, Independent Skills, Adjustment and Combat. Local evidence only.
import assert from 'node:assert/strict'
import { decision } from '../../src/encounters/decisions.ts'
import { combat, reportStep, finished } from '../../src/rules/combat.ts'
import { outcome } from '../../src/rules/effects.ts'
import { active, nameOf } from '../../src/rules/conditions.ts'
import { choice } from '../review12.mjs'

const unit = (c, id) => c.state.field.find((u) => u.id === id)
const health = (v) => (v.success ? Math.max(0, v.final) : 0)
const flags = (u) => new Map(active(u.conditions).map((t) => [nameOf(t), t.magnitude]))
export function fight(player, foe, seed, mode = 'normal', apart = false) {
  const child = player.independent.at(-1),
    id = 'player/' + child.ownerSkill,
    p = child.skills[0]
  const signature = JSON.stringify([id, p.name])
  let c = combat({ player, seed, variedFlaws: true, enemies: [{ id: 'enemy0', build: foe }] })
  const r = {
    offers: 0,
    used: 0,
    helped: 0,
    plus: 0,
    shield: 0,
    heal: 0,
    boon: 0,
    clean: 0,
    target: 0,
    hurt: 0,
    weak: 0,
    lost: 0,
    paid: 0,
    shared: 0,
    separated: 0,
    steps: 0,
  }
  const mods = new Map(),
    used = {}
  const mine = (a) => a.type === 'use' && a.id === id && a.name === p.name
  while (!finished(c) && c.stage !== 'defeat') {
    assert(++r.steps < 3000, 'runaway ' + [seed, mode])
    const d = decision(c),
      stack = c.state.stack,
      frame = stack.at(-1),
      e = frame?.event,
      owner = unit(c, 'player'),
      pet = unit(c, id)
    let cmd = d.auto
    if (!cmd) {
      // A player who understands which side Support helps. Do not volunteer to
      // bolster the opposition or buy an additional use with the owner's AP.
      const options = d.options.filter((o) => !mine(o.cmd))
      const possible = d.options.filter((o) => {
        if (!mine(o.cmd)) return false
        const target = o.cmd.choice.targets[0]
        if (p.labels.includes('Support'))
          return (
            !e.resolved &&
            e.source === 'player' &&
            target.startsWith('enemy') &&
            !(frame.critical && e.initial < 0)
          )
        if (target !== 'player') return false
        if (p.labels.includes('Defend'))
          return !e.resolved && e.initial >= 0 && e.source.startsWith('enemy')
        if (p.labels.includes('Recover')) return owner.damage > 0
        return e.source === 'player' && e.targets.some((t) => t.startsWith('enemy'))
      })
      const pick =
        possible.find((o) => o.cmd.choice.free) ?? (mode === 'repeat' ? possible[0] : undefined)
      if (pick) r.offers++
      if (mode !== 'mute' && pick) cmd = pick.cmd
      else cmd = choice(c, { ...d, options }, used).cmd
      if (cmd.type === 'deploy' && apart) {
        cmd =
          d.options.find(
            (o) => o.cmd.zone === cmd.zone && Math.abs(o.cmd.independents[id] - cmd.zone) === 1
          )?.cmd ?? cmd
        r.separated = +(cmd.independents[id] !== cmd.zone)
      }
    }
    if (cmd.type === 'use') {
      if (mine(cmd)) {
        r.used++
        if (!cmd.choice.free) {
          assert.equal(mode, 'repeat')
          r.repeats = (r.repeats ?? 0) + 1
        }
      } else if (cmd.id === id) r.shared++
      if (cmd.id.startsWith('enemy') && cmd.choice.targets.includes(id)) r.target++
    }
    const { next, result } = reportStep(c, cmd)
    if (mine(cmd) && !cmd.choice.free) {
      assert.equal(pet.ap, 0)
      if (!next.critical) assert(unit(next, 'player').ap < owner.ap)
    }
    if (mine(cmd) && cmd.choice.free && unit(next, 'player').ap < owner.ap) {
      assert.equal(unit(next, 'player').ap, owner.ap - 1)
      assert(next.state.stack.at(-1)?.critical && next.state.stack.at(-1).event.initial < 0)
      r.paid++
    }
    if (result?.results && frame) {
      if (frame.skill === signature) {
        const a = unit(next, 'player'),
          pre = flags(owner),
          post = flags(a)
        const healed = Math.max(0, owner.damage - a.damage)
        const boon =
          p.labels.includes('Bolster') &&
          [...post].some(([k, v]) => p.labels.includes(k) && (pre.get(k) ?? 0) < v)
        const clean =
          p.labels.includes('Remove Bane') &&
          active(owner.conditions).some(
            (t) => t.kind === 'Bane' && (post.get(nameOf(t)) ?? 0) < t.magnitude
          )
        r.heal += healed
        r.boon += +boon
        r.clean += +clean
        if (healed || boon || clean) r.helped++
        // Remember only this purchase's applied adjustment on its immediate parent.
        if (p.labels.includes('Support') || p.labels.includes('Defend')) {
          const key = p.labels.includes('Support') ? 'support' : 'opposition'
          const parent = next.state.stack.at(-2)
          for (const [target, m] of parent.adjustments) {
            const before = stack.at(-2).adjustments.get(target)[key].length
            if (m[key][before] > 0) mods.set(stack.length - 2, { target, key, index: before })
          }
        }
      }
      const mod = mods.get(stack.length - 1)
      mods.delete(stack.length - 1)
      for (const group of result.results) {
        const t = unit(c, group.id)
        if (!t) continue
        const part = frame.use.parts.find((v) => v.id === group.id)
        for (const [i, v] of group.results.entries()) {
          const effect = part.effects[cmd.choices?.order?.[t.id]?.[i] ?? i].effect
          const a = {
            initial: e.initial,
            critical: frame.critical,
            own: e.kind === 'Other' || e.source === t.id,
            tags: frame.use.tags,
            ...frame.adjustments.get(t.id),
          }
          if (t.id === id && ['Damage', 'Bane'].includes(effect.kind)) {
            if (effect.kind === 'Damage' && health(v)) r.hurt++
            if (
              health(v) !==
              health(
                outcome(
                  t.conditions.filter((q) => !child.flaws.some((f) => f.name === q.origin)),
                  a,
                  effect
                )
              )
            )
              r.weak++
          }
          if (mod?.target !== t.id || effect.kind !== 'Damage') continue
          const without = outcome(
            t.conditions,
            { ...a, [mod.key]: a[mod.key].filter((_, j) => j !== mod.index) },
            effect
          )
          const delta =
            Math.min(health(v), t.threshold - t.damage) -
            Math.min(health(without), t.threshold - t.damage)
          if (delta > 0 && mod.key === 'support') r.plus += delta
          else if (delta < 0 && mod.key === 'opposition') r.shield -= delta
          else continue
          r.helped++
        }
      }
    }
    if (pet.defeated || unit(next, id).defeated) r.lost = 1
    c = next
  }
  return { ...r, won: +(c.stage === 'won'), rounds: c.state.time.round }
}
