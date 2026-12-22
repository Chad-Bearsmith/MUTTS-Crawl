// Review 37. Replay comparable arms using the real planner, AI and combat resolver.
// Information used for measurement is never an input to the player policy.
import assert from 'node:assert/strict'
import { design, roles, controls } from './design.mjs'
import { rows } from './results.mjs'
import { isDeepStrictEqual } from 'node:util'
import { pool } from '../review36/pairs.mjs'
import { choice } from '../review12.mjs'
import { decision } from '../../src/encounters/decisions.ts'
import { combat, reportStep, finished } from '../../src/rules/combat.ts'
import { rollEffects } from '../../src/rules/conditions.ts'
import { outcome } from '../../src/rules/effects.ts'
import { assembleStarter } from '../../src/rules/starters.ts'
import { stream } from '../../src/rules/construction.ts'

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
export function fight(player, foe, seed, policy, linked = []) {
  let c = combat({ player, seed, enemies: [{ id: 'enemy0', build: foe }] })
  const used = {},
    first = c.order[0].id === 'player',
    events = { first },
    m = { peak: 0, impact: 0, triggered: false, weakest: null }
  let steps = 0,
    trace = '',
    broken
  while (!finished(c) && c.stage !== 'defeat') {
    assert(++steps < 3000, 'Long fight ' + seed)
    const d = decision(c),
      cmd = d.auto ?? pick(c, d, used, policy)
    const u = unit(c, 'enemy0'),
      frame = c.state.stack.at(-1)
    const step = reportStep(c, cmd)
    for (const signature of linked) {
      const f = signature && u.conditions.find((t) => t.origin === signature.name)
      const live = f && !f.inactive && !u.defeated && f.magnitude > 0
      if (live) {
        m.peak = Math.max(m.peak, f.magnitude)
        const without = u.conditions.filter((t) => t !== f)
        if (f.label === 'Hinder X' && cmd.type === 'use' && cmd.id === 'enemy0' && cmd.name === f.x) {
          const skill = foe.skills.find((s) => s.name === cmd.name)
          const ignored = cmd.choice.remove?.enemy0?.filter((x) => x.kind === 'Bane').map((x) => x.name)
          const roll = (cs) =>
            skill.total +
            rollEffects(
              cs,
              [skill.name, ...skill.labels],
              !skill.labels.includes('Self Only'),
              false,
              ignored
            ).delta
          if (roll(u.conditions) < roll(without)) {
            m.impact++
            m.weakest = Math.min(m.weakest ?? Infinity, roll(u.conditions))
          }
        }
        if (
          (f.label === 'Reduce Recover' || f.label === 'Amplify Bane' || f.label === 'Amplify X') &&
          step.result?.results &&
          frame
        ) {
          const a = frame.adjustments.get('enemy0')
          const g = step.result.results.find((x) => x.id === 'enemy0')
          if (a && g)
            for (const [i, o] of g.results.entries()) {
              const idx = cmd.choices?.order?.enemy0?.[i] ?? i
              const part = frame.use.parts.find((t) => t.id === 'enemy0').effects[idx]
              const e = part.effect
              if (
                part.wait ||
                e.kind !==
                  (f.label === 'Reduce Recover'
                    ? 'Recover'
                    : f.label === 'Amplify X'
                      ? 'Damage'
                      : 'Bane') ||
                (f.label === 'Amplify X' && f.x !== e.label)
              )
                continue
              const eff = (cs) =>
                outcome(
                  cs,
                  {
                    initial: frame.event.initial,
                    critical: frame.critical,
                    own: frame.event.kind === 'Other' || frame.event.source === 'enemy0',
                    tags: frame.use.tags,
                    ...a,
                  },
                  e
                )
              const base = eff(without),
                actual = eff(u.conditions)
              assert.equal(actual.final, o.final)
              if (base.final !== o.final && (base.success || o.success)) m.impact++
            }
        }
      }
      if (signature) {
        const next = unit(step.next, 'enemy0').conditions.find((t) => t.origin === signature.name)
        if (
          next &&
          !next.inactive &&
          next.magnitude > 0 &&
          (next.magnitude > signature.magnitude || f?.inactive)
        )
          m.triggered = true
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
              linked.length &&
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
  return { win: +(c.stage === 'won'), rounds: c.state.time.round - 2, first, trace, events, ...m }
}
if (import.meta.main) {
  const [version, fold, shard = 0, stride = 1] = process.argv.slice(2).map(Number)
  const { pc, en } = pool(fold >= 2 ? 128 : 64)
  const prior =
    (version === 4 && fold < 2) || version === 5
      ? new Map(rows(version - 1, fold).map((r) => [r.seed + r.policy, r]))
      : undefined
  if (prior) assert.equal(prior.size, 640)
  for (const [k, role] of roles.entries()) {
    for (const [i, [plan, list]] of [...pc].entries()) {
      if (i % stride !== shard) continue
      const { seed: ps, choice: index, card } = list[fold * 8 + ((i + k) % 8)]
      const es = en.get(role)[(i + fold * 32) % (fold >= 2 ? 128 : 64)]
      const seed = stream((0x370a1100 + 64 * k + i + fold * 4096) >>> 0).draw(2 ** 32)
      const hero = assembleStarter(card, ps)
      const { build, signature, linked, shadow, original } = design(es, version)
      for (const policy of ['normal', 'pressure']) {
        // Same construction, policies, controls and random stream. Reuse a
        // matched row only if the final purchases are identical, including names.
        const previous = prior?.get(seed + policy)
        if (previous && version === 4 && isDeepStrictEqual(build, design(es, 3).build)) {
          assert.deepEqual(
            [plan, role, ps, index, es],
            [previous.plan, previous.role, previous.ps, previous.index, previous.es]
          )
          console.log(JSON.stringify({ ...previous, version, reused: true }))
          continue
        }
        const arms =
          version === 1
            ? { release: original, shadow, study: build }
            : { ...controls(original), shadow, study: build }
        if (previous) {
          delete arms.release
          delete arms.tempo
          delete arms.static
        }
        if (version >= 3)
          arms.bare = { ...original, skills: original.skills.filter((p) => p.fn !== 'Flaw') }
        const results = {}
        for (const [name, b] of Object.entries(arms))
          results[name] = fight(hero, b, seed, policy, name === 'study' ? linked : undefined)
        const { study, shadow: control } = results
        const different = ['win', 'rounds', 'trace', 'first'].some((key) => study[key] !== control[key])
        const vsBare =
          results.bare &&
          Object.fromEntries(
            Object.entries(results)
              .filter(([k]) => !['bare', 'shadow'].includes(k))
              .map(([k, s]) => [
                k,
                ['win', 'rounds', 'trace', 'first'].some((key) => s[key] !== results.bare[key]),
              ])
          )
        if (previous) for (const k of ['release', 'tempo', 'static']) vsBare[k] = previous.vsBare[k]
        const { peak, impact, triggered, weakest, events } = study
        const brief = Object.fromEntries(
          Object.entries(results).map(([k, r]) => [k, [r.win, r.rounds, r.first]])
        )
        if (previous) for (const k of ['release', 'tempo', 'static']) brief[k] = previous.brief[k]
        console.log(
          JSON.stringify({
            role,
            plan,
            ps,
            index,
            es,
            seed,
            policy,
            version,
            fold,
            name: signature.name,
            impact,
            peak,
            triggered,
            weakest,
            different,
            vsBare,
            events,
            brief,
          })
        )
      }
    }
  }
}
