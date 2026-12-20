import { active } from '../src/rules/conditions.ts'
// Offline player policy shared by the two fresh-character reviews.
import { inRange } from '../src/rules/events.ts'
export function choose(c, d, used, seed, apart = false) {
  const [p] = c.state.field
  const pet = c.state.field.find((u) => u.owner === p.id)
  const f = c.state.stack.at(-1)?.event
  const enemy = focus(c, d)
  const r = c.state.time.round
  function score(o) {
    const a = o.cmd,
      q = a.choice,
      n = a.name
    if (a.type === 'deploy') {
      const near = 1 + (seed % 4)
      return (
        20 -
        4 * Math.abs(a.zone - near) -
        (pet ? Math.abs(Math.abs(a.independents[pet.id] - a.zone) - (apart ? 1 : 0)) : 0)
      )
    }
    if (a.type === 'activate') return a.enable && !used.activation ? 85 + a.boons.length : 0
    if (a.type === 'critical') return ['double', 'own'].includes(a.effect) ? 25 : 1
    if (a.type === 'accept') return 40
    if (a.type === 'move') {
      const attacks = p.catalog.filter(
        (i) => i.purchase.fn === 'Action' && i.purchase.labels.includes('Attack')
      )
      const gap = (z) =>
        Math.min(
          5,
          ...attacks.flatMap((i) =>
            [0, 1, 2, 3, 4]
              .filter((k) => inRange(i.purchase.labels, k, false))
              .map((k) => Math.abs(Math.abs(z - enemy.zone) - k))
          )
        )
      return a.id === 'player' && gap(a.zone) < gap(p.zone) ? 6 : 0
    }
    if (a.type === 'pass' && a.choices) {
      // An unresolved destination can outlive the last Enemy.
      const z = Object.values(a.choices.destinations)[0]
      return enemy ? 10 - Math.abs(z - enemy.zone) : 10
    }
    if (a.type !== 'use') return ['end', 'pass'].includes(a.type) ? 5 : 1
    const t = q.targets[0],
      targets = q.targets.map((id) => c.state.field.find((u) => u.id === id))
    const good = targets.every((u) => u.allied)
    const has = (l) => o.skill.labels.includes(l)
    const before = f && !f.resolved
    if (has('Attack')) return !good && t === enemy.id ? (f ? 86 : 35) : 0
    if (has('Defend')) {
      if (!before || f.initial < 0 || !good || !f.targets.includes(t)) return 0
      return 64 + Number(q.free) * 7 + Number(!!q.interpose) * 9
    }
    if (has('Support')) return before && f.source === 'player' && good ? 80 : 0
    if (['Salt Draw', 'Silver Cloth', 'Snuff Light'].includes(n))
      return q.remove?.[t]?.some((v) => v.kind === (good ? 'Bane' : 'Boon')) && !used[n + r] ? 71 : 0
    if (n === 'Spread the Sky') return !used[n] && good && targets.length === 2 ? 78 : 0
    if (n === 'Scatter') return t === pet.id ? 85 : 0
    if (has('Recover')) {
      if (!good || !targets.some((u) => u.damage > 0)) return 0
      if (targets.some((u) => u.defeated) && has('Resuscitate')) return 96
      return f || (!used[n + r] && targets.some((u) => u.damage >= u.threshold * 0.25))
        ? 58 + targets.length
        : 0
    }
    if (f && good) return 62
    if (c.stage === 'deploymentSkills') return 53
    return 0
  }
  return d.options.map((o) => [o, score(o)]).sort((a, b) => b[1] - a[1])[0][0]
}

// Keep the solo decision order. In a group, focus fire on a legal target,
// then prioritize Damage already dealt and proximity.
function focus(c, d) {
  const p = c.state.field[0]
  const alive = c.state.field.filter((u) => !u.allied && !u.removed)
  if (alive.length < 2) return alive[0]
  const targets = new Set(
    d.options
      .filter((o) => o.cmd.type === 'use' && o.skill.labels.includes('Attack'))
      .flatMap((o) => o.cmd.choice.targets)
  )
  const rank = (u) =>
    1000 * Number(!u.defeated) +
    100 * Number(targets.has(u.id)) +
    (10 * u.damage) / u.threshold -
    Math.abs(p.zone - u.zone)
  return alive.sort((a, b) => rank(b) - rank(a))[0]
}
export function informedChoice(c, d, used, seed) {
  const base = choose(c, d, used, seed)
  const p = c.state.field[0],
    foe = focus(c, d)
  if (!foe) return base
  const opts = d.options.filter((o) => o.cmd.type === 'use')
  const first = (name) => opts.find((o) => o.cmd.name === name)
  const offense = (o) => o.skill.labels.includes('Attack') && o.cmd.choice.targets.includes(foe.id)
  if (d.title === 'Your Turn') {
    const attacks = opts.filter(offense)
    const stocked = active(p.conditions).some((c) => c.label === 'Z' && c.magnitude >= 3)
    if (first('Work the Bellows') && !stocked) return first('Work the Bellows')
    if (first('Wind the Clock') && !used['Wind the Clock'] && p.ap >= 2) return first('Wind the Clock')
    const gap = Math.abs(foe.zone - p.zone)
    if (first('Slip the Surface') && (p.damage > 0 || gap > 2)) return first('Slip the Surface')
    if (first('Full Sail') && (p.damage > 0 || gap > 1)) return first('Full Sail')
    const finish = attacks.find((o) => ['Hear Ye', 'Break the Seal'].includes(o.cmd.name))
    if (finish) return finish
    // A conditional shot can be unavailable even though its printed range
    // covers the field. Use today's legal options before ending a turn.
    if (!attacks.length && base.cmd.type === 'end') {
      const step = d.options.find(
        (o) => o.cmd.type === 'move' && o.cmd.id === p.id && Math.abs(o.cmd.zone - foe.zone) < gap
      )
      if (step) return step
    }
    if (attacks.length > 1 && attacks[0].skill === attacks[1].skill) {
      const note = p.damage ? 'Low Note' : 'High Note'
      const t = p.catalog
        .find((i) => i.purchase.name === note)
        ?.purchase.bindings.find((t) => t.id === 'trigger.on-x')
      const option = attacks.find((o) => o.cmd.choice.damage === t?.x)
      if (option) return option
    }
  }
  if (d.title === 'Reaction' || d.title === 'After Resolution') {
    const hit = c.state.stack.at(-1)?.event
    const child = opts.find(
      (o) =>
        o.cmd.id !== 'player' &&
        o.cmd.choice.free &&
        ((o.cmd.name === 'Guide the Flame' &&
          o.cmd.choice.targets.includes(foe.id) &&
          hit?.source === 'player') ||
          (o.cmd.name === 'Lock the Gate' &&
            o.cmd.choice.targets.includes('player') &&
            hit?.initial > 0) ||
          (o.cmd.name === 'Return the Breath' &&
            o.cmd.choice.targets.includes('player') &&
            p.damage > 0))
    )
    if (child) return child
    const ret = opts.find((o) => offense(o) && o.cmd.choice.free)
    if (ret) return ret
    if (
      base.cmd.type === 'use' &&
      !base.cmd.choice.free &&
      !base.skill.labels.includes('Innate') &&
      hit?.initial < 12
    )
      return d.options.find((o) => o.cmd.type === 'pass') ?? base
  }
  return base
}
