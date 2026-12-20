// Matched fresh openings against standard Basic Foes. Each arm is isolated.
// Prefer the new item once when there is a real target. Keep the Enemy AI.
import { journey } from '../src/journey/journey.ts'
import { stock, bonus, drop, otherBonus } from '../src/journey/goods.ts'
import { stepParty } from '../src/rules/party.ts'
import { generateEnemy } from '../src/rules/build.ts'
import { combat, finished, reportStep } from '../src/rules/combat.ts'
import { decision } from '../src/encounters/decisions.ts'
import { choose } from './reviewPolicy.mjs'
import { draft } from '../src/rules/starters.ts'
import { enemyPlan } from '../src/rules/enemy.ts'
function fight(player, foe, seed, p, arm) {
  let c = combat({ seed, player, enemies: [{ id: 'enemy0', build: foe }] })
  const used = {},
    name = p?.name
  let uses = 0,
    free = 0,
    steps = 0,
    open = 0
  while (!finished(c) && steps++ < 850 && c.state.time.round <= 45) {
    const d = decision(c)
    let a = d.auto
    if (!a) {
      const parent = c.state.stack.at(-1)?.event
      const valid = d.options.filter((o) => {
        const b = o.cmd
        if (b.type !== 'use' || b.name !== name) return false
        const targets = b.choice.targets.map((id) => c.state.field.find((u) => u.id === id))
        const has = (l) => p.labels.includes(l)
        if (has('Attack'))
          return (
            targets.some((t) => !t.allied) &&
            (!uses ||
              !d.options.some(
                (t) =>
                  t.cmd.type === 'use' &&
                  t.cmd.name !== name &&
                  t.skill.labels.includes('Attack') &&
                  t.cmd.choice.targets.includes('enemy0')
              ))
          )
        if (has('Support'))
          return !!parent && !parent.resolved && parent.source === 'player' && b.choice.free
        if (has('Defend'))
          return (
            !!parent &&
            !parent.resolved &&
            parent.initial >= 0 &&
            targets.every((t) => t.allied && parent.targets.includes(t.id)) &&
            b.choice.free
          )
        if (has('Recover'))
          return targets.some((t) => t.allied && t.damage > 0) && (!parent || b.choice.free)
        return has('Bolster') && !uses && targets.every((t) => t.allied)
      })
      if (valid.length) open++
      const base = choose(c, d, used, seed)
      a = (valid[0] ?? base).cmd
    }
    if (a.type === 'use' && a.id !== 'enemy0') {
      used[a.name] = used[a.name + c.state.time.round] = true
      if (a.name === name) {
        uses++
        free += +!!a.choice.free
      }
    }
    if (a.type === 'activate') used.activation = true
    c = reportStep(c, a).next
  }
  return {
    seed,
    arm,
    opponent: enemyPlan(seed * 13),
    plan: draft(seed)[seed % 3].plan,
    name,
    fn: p?.fn,
    total: p?.total,
    uses,
    free,
    open,
    result: finished(c) ? c.stage : 'limit',
    rounds: c.state.time.round,
  }
}
const count = Number(process.argv[2] ?? 48)
for (let i = 1; i <= count; i++) {
  const s = journey(i, i % 3).party
  const table = drop(i, 1)
  const foe = generateEnemy(i * 13)
  const partner = bonus(s, { ...table, kind: 'Independent' })
  const group = stepParty(s, partner)
  const skill = bonus(s, { ...table, kind: 'Skill' })
  const alt = otherBonus(s, { ...table, kind: 'Skill' }, skill)
  const altBody = otherBonus(s, { ...table, kind: 'Independent' }, partner)
  const extra = bonus(group, { ...drop(i, 2), kind: 'Skill' }, partner.skill.name)
  const altGift = otherBonus(group, { ...drop(i, 2), kind: 'Skill' }, extra)
  const gear = stock(i, 1, i % 2 === 0, s)[2].skill
  for (const [arm, next, p] of [
    ['start', s],
    ['skill', stepParty(s, skill), skill.skill],
    ['partner', group, partner.independent.skills[0]],
    ['recipient', stepParty(group, extra), extra.skill],
    ['otherSkill', stepParty(s, alt), alt.skill],
    ['otherPartner', stepParty(s, altBody), altBody.independent.skills[0]],
    ['otherRecipient', stepParty(group, altGift), altGift.skill],
    ['equipment', stepParty(s, { type: 'awardSkill', skill: gear }), gear],
  ]) {
    console.log(JSON.stringify(fight(next.build, foe, i, p, arm)))
  }
}
