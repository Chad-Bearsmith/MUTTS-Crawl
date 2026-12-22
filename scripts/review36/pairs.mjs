// SRD Flaw Rules, Build Design §26. Matched counterfactuals, never playable builds.
// No Environment, equipment, hidden Enemy information, substitutions or progression.
import assert from 'node:assert/strict'
import { duel } from '../review165/fresh.mjs'
import { plans, draft, assembleStarter } from '../../src/rules/starters.ts'
import { enemyPlans, enemyPlan, generateEnemy } from '../../src/rules/enemy.ts'
import { stream } from '../../src/rules/construction.ts'
import { lookup } from '../../src/rules/library.ts'

export function pool(count = 8) {
  const pc = new Map(plans.map((p) => [p, []])),
    en = new Map(enemyPlans.map((p) => [p, []]))
  for (let i = 1; [...pc.values(), ...en.values()].some((l) => l.length < count); i++) {
    assert(i < 50000)
    const seed = Math.imul(0x9e3779b9, i) >>> 0
    for (const [choice, card] of draft(seed).entries()) {
      const list = pc.get(card.plan)
      if (list.length < count) list.push({ seed, choice, card })
    }
    const list = en.get(enemyPlan(seed))
    if (list.length < count) list.push(seed)
  }
  return { pc, en }
}
export function attacks(b) {
  const s = [...b.skills, ...b.independent.flatMap((c) => c.skills)].filter((p) => p.fn !== 'Flaw')
  const elements = new Set(
    s
      .filter((p) => p.labels.includes('Attack'))
      .flatMap((p) =>
        p.bindings.filter((t) => t.id.startsWith('damage.')).map((t) => lookup(t.id).label)
      )
  )
  return { elements, bane: s.some((p) => p.bindings.some((t) => lookup(t.id).category === 'Bane')) }
}
export function possible(f, att) {
  return (
    f.labels.includes('Hinder Initiative') ||
    (f.labels.includes('Amplify Bane') && att.bane) ||
    f.bindings.some((t) => t.id === 'bane.amplify-x' && att.elements.has(t.x))
  )
}
if (import.meta.main) {
  const [start = '0', stride = '1'] = process.argv.slice(2)
  const { pc, en } = pool()
  for (const [i, plan] of plans.entries()) {
    if (i % +stride !== +start) continue
    const bs = pc.get(plan).map(({ card, seed }) => assembleStarter(card, seed))
    for (const [j, name] of enemyPlans.entries()) {
      const pi = (j + Math.floor(i / 8)) % 8,
        ei = (i + Math.floor(j / 8)) % 8,
        ps = pc.get(plan)[pi],
        es = en.get(name)[ei]
      const p = bs[pi],
        e = generateEnemy(es),
        f = e.skills.filter((a) => a.fn === 'Flaw'),
        att = attacks(p)
      const without = { ...e, skills: e.skills.filter((a) => a.fn !== 'Flaw') }
      const key = stream(0x360000 + i * 64 + j).draw(2 ** 32)
      const a = duel(p, e, key, 0),
        b = duel(p, without, key, 0)
      const keyStats = (r) => [r.first, r.won, r.rounds, r.acted, r.hurt, r.pc, r.foeUses]
      console.log(
        JSON.stringify({
          i,
          j,
          plan,
          name,
          ps: ps.seed,
          choice: ps.choice,
          es,
          key,
          flaws: f.map((x) => x.name),
          pattern: f[0].name,
          damage: [...att.elements],
          bane: att.bane,
          match: f.filter((x) => possible(x, att)).reduce((n, p) => n + p.points, 0),
          won: a.won,
          baseline: b.won,
          changed: JSON.stringify(keyStats(a)) !== JSON.stringify(keyStats(b)),
          initiative: a.first !== b.first,
          rounds: a.rounds,
          baseRounds: b.rounds,
        })
      )
    }
  }
}
