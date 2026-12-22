// Review 38. Reuse Review 37 decisions, record resolved effects on the owner.
import assert from 'node:assert/strict'
import { active, nameOf } from '../../src/rules/conditions.ts'
import { choice } from '../review12.mjs'
import { decision } from '../../src/encounters/decisions.ts'
import { combat, reportStep, finished } from '../../src/rules/combat.ts'
import { rollEffects } from '../../src/rules/conditions.ts'
import { outcome } from '../../src/rules/effects.ts'
function pick(c, d, used, policy) {
  if (policy === 'pressure' && d.title === 'Your Turn') {
    const hit = d.options.find(
      (o) =>
        o.cmd.type === 'use' &&
        o.skill?.labels.includes('Attack') &&
        o.cmd.choice.targets.includes('enemy0') &&
        !o.cmd.choice.delayUntil
    )
    if (hit) {
      const n = hit.cmd.name
      used[n] = used[n + c.state.time.round] = true
      return hit.cmd
    }
  }
  return choice(c, d, used).cmd
}
const unit = (c, id) => c.state.field.find((u) => u.id === id)
export function fight(player, foe, seed, policy, signature, preferOther = false, variedFlaws = false) {
  let c = combat({ player, seed, variedFlaws, enemies: [{ id: 'enemy0', build: foe }] })
  const used = {},
    first = c.order[0].id === 'player',
    events = { first, used: [], banes: [], boons: [], hits: [] },
    m = { peak: 0, impact: 0, self: 0, other: 0 }
  let steps = 0,
    trace = '',
    broken
  while (!finished(c) && c.stage !== 'defeat') {
    assert(++steps < 3000, 'Long fight ' + seed)
    const d = decision(c)
    let cmd = d.auto ?? pick(c, d, used, policy)
    if (preferOther && !d.auto && cmd.type === 'use' && cmd.id === 'player') {
      const alt = d.options
        .map((o) => o.cmd)
        .find(
          (a) =>
            a.type === 'use' &&
            a.name === cmd.name &&
            a.id === cmd.id &&
            JSON.stringify(a.choice.targets) === JSON.stringify(cmd.choice.targets) &&
            a.choice.remove?.player?.some((t) => t.kind === 'Bane' && t.name !== 'Reduce Remove Bane') &&
            !a.choice.remove.player.some((t) => t.name === 'Reduce Remove Bane')
        )
      if (alt) cmd = alt
    }
    const frame = c.state.stack.at(-1)
    const step = reportStep(c, cmd)
    const owner = unit(c, 'player')
    if (signature) {
      const f = owner.conditions.find(
        (t) => t.origin === signature.name && !t.inactive && t.magnitude > 0
      )
      if (f) {
        m.peak = Math.max(m.peak, f.magnitude)
        const without = owner.conditions.filter((t) => t !== f)
        if (f.label === 'Hinder X' && cmd.type === 'use' && cmd.id === 'player' && cmd.name === f.x) {
          const skill = player.skills.find((s) => s.name === cmd.name)
          const roll = (cs) =>
            skill.total +
            rollEffects(cs, [skill.name, ...skill.labels], !skill.labels.includes('Self Only')).delta
          if (roll(owner.conditions) < roll(without)) m.impact++
        }
        if (step.result?.results && frame) {
          const a = frame.adjustments.get('player')
          const g = step.result.results.find((x) => x.id === 'player')
          if (a && g)
            for (const [i, o] of g.results.entries()) {
              const idx = cmd.choices?.order?.player?.[i] ?? i
              const part = frame.use.parts.find((t) => t.id === 'player').effects[idx]
              if (part.wait) continue
              const eff = (cs) =>
                outcome(
                  cs,
                  {
                    initial: frame.event.initial,
                    critical: frame.critical,
                    own: frame.event.kind === 'Other' || frame.event.source === 'player',
                    tags: frame.use.tags,
                    ...a,
                  },
                  part.effect
                )
              const base = eff(without),
                actual = eff(owner.conditions)
              if (actual.final === o.final && base.final !== o.final && (base.success || o.success))
                m.impact++
            }
        }
      }
    }
    if (cmd.type === 'use') trace += '|' + cmd.id + ':' + cmd.name
    // Attribute only a directly resolved hit. A delayed pulse or residual
    // wound without a visible source should not invent an elemental trauma.
    if (step.result?.results && frame) {
      for (const g of step.result.results)
        for (const [i, o] of g.results.entries()) {
          const idx = cmd.choices?.order?.[g.id]?.[i] ?? i
          const part = frame.use.parts.find((t) => t.id === g.id).effects[idx]
          if (part.wait) continue
          const enemy = unit(c, frame.event.source)?.allied === false
          if (frame.event.source === 'player' && frame.skill) {
            const skill = JSON.parse(frame.skill)[1]
            if (!events.used.includes(skill)) events.used.push(skill)
          }
          if (g.id === 'player' && part.effect.kind === 'Remove' && part.effect.selected.kind === 'Bane')
            m[part.effect.selected.name === 'Reduce Remove Bane' ? 'self' : 'other']++
          if (g.id === 'player' && o.success && o.final > 0) {
            const e = part.effect
            const add = (list, x) => {
              if (!list.includes(x)) list.push(x)
            }
            const own =
              frame.event.source === 'player' && frame.skill && !frame.use.tags.includes('Unreducable')
            const skill = own ? JSON.parse(frame.skill)[1] : undefined
            const mag = (u, kind, n) =>
              active(u.conditions).find((t) => t.kind === kind && nameOf(t) === n)?.magnitude ?? 0
            const next = unit(step.next, 'player')
            if (own && e.kind === 'Recover' && owner.damage > next.damage)
              add((events.healers ??= []), skill)
            if (own && e.kind === 'Boon' && mag(next, 'Boon', nameOf(e.condition)) > 0)
              add((events.bolsters ??= []), skill)
            if (
              e.kind === 'Remove' &&
              mag(owner, e.selected.kind, e.selected.name) > mag(next, e.selected.kind, e.selected.name)
            ) {
              if (own && e.selected.kind === 'Bane') add((events.cleansers ??= []), skill)
              if (enemy && e.selected.kind === 'Boon') add((events.lost ??= []), e.selected.name)
            }
            if (e.kind === 'Damage' && enemy) add(events.hits, e.label)
            if (e.kind === 'Bane' && enemy) add(events.banes, nameOf(e.condition))
            if (e.kind === 'Boon' && !enemy && !frame.use.tags.includes('Unreducable'))
              add(events.boons, nameOf(e.condition))
            if (
              e.kind === 'Recover' &&
              !enemy &&
              !frame.use.tags.includes('Unreducable') &&
              unit(c, 'player').damage > 0
            )
              events.heal = true
            if (
              e.kind === 'Remove' &&
              e.selected.kind === 'Bane' &&
              !enemy &&
              !frame.use.tags.includes('Unreducable')
            )
              events.cleansed = true
            if (e.kind === 'Remove' && e.selected.kind === 'Boon' && enemy) events.stripped = true
          }
          if (
            g.id === 'player' &&
            part.effect.kind === 'Bane' &&
            o.success &&
            o.final > 0 &&
            unit(c, frame.event.source)?.allied === false
          )
            events.bane = true
          if (frame.event.source === 'player' && part.effect.kind === 'Defend' && !o.success) {
            broken = { round: c.state.time.round, name: JSON.parse(frame.skill)[1] }
          }
          if (
            g.id === 'player' &&
            part.effect.kind === 'Damage' &&
            o.final > 0 &&
            o.success &&
            unit(step.next, 'player').defeated &&
            !unit(c, 'player').defeated &&
            unit(c, 'player').damage + o.final >= unit(c, 'player').threshold
          ) {
            events.type = part.effect.label
            if (
              unit(step.next, frame.event.source)?.allied === false &&
              !unit(step.next, frame.event.source).defeated
            )
              events.recurs = true
            if (broken?.round === c.state.time.round) events.failed = broken.name
          }
        }
    }
    if (!unit(step.next, 'player').defeated) {
      delete events.type
      delete events.failed
      delete events.recurs
    }
    c = step.next
  }
  assert(['defeat', 'won'].includes(c.stage))
  events.otherDamage = events.hits.filter((t) => t !== events.type)
  return {
    ...(variedFlaws ? { actualOffer: c.offer, evidence: c.evidence, endActor: unit(c, 'player') } : {}),
    win: +(c.stage === 'won'),
    rounds: c.state.time.round - 2,
    first,
    trace,
    events,
    ...m,
  }
}
