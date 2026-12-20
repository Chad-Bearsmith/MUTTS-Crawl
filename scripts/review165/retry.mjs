// SRD 35, Skills and Resolutions. Same injured state as tests/drafts.test.ts.
import assert from 'node:assert/strict'
import { members } from '../../src/rules/combat.ts'
import { prepare, useSkill, finish, refresh } from '../../src/rules/runtime.ts'
import { lookup } from '../../src/rules/library.ts'
import { resolveRoll } from '../../src/dice.ts'
import { draft, generateBuild } from '../../src/rules/starters.ts'
export function retry(b) {
  const [pc] = members('pc', b, true),
    [foe] = members('foe', b, false)
  const field = [pc, foe]
  foe.zone = 2
  pc.zone = 1
  pc.ap = 2
  foe.conditions = []
  pc.damage = Math.floor(pc.threshold / 2)
  refresh(pc)
  const p = b.skills[0]
  const cmd = {
    active: 'pc',
    targets: ['foe'],
    round: 1,
    turn: 1,
    damage: lookup(p.bindings.find((t) => t.id.startsWith('damage.')).id).label,
  }
  const before = prepare(field, pc, p.name, cmd)
  const ten = Array.from(
    { length: 100 },
    (_, i) => resolveRoll(i + 1, before.total, before.mode).degrees
  ).filter((d) => d >= 10).length
  const miss = useSkill(field, pc, p.name, cmd, 98)
  assert(miss.roll.degrees < 0)
  finish(field, miss.frame, { turn: 1 })
  const again = prepare(field, pc, p.name, cmd)
  assert.equal(again.cost.required, 1)
  assert.equal(pc.ap, 1)
  assert(again.total > p.total)
  return ten
}
if (import.meta.main) {
  let worst = {}
  for (let seed = 0; seed < 220; seed++)
    for (const [slot, card] of draft(seed).entries()) {
      const b = generateBuild(seed, slot)
      try {
        const ten = retry(b)
        if (ten < 60 && (!worst[card.plan] || worst[card.plan].ten > ten))
          worst[card.plan] = { ten, raw: b.skills[0].total, seed, slot }
      } catch (e) {
        console.error(card.plan, seed, e.message)
        throw e
      }
    }
  console.log(worst)
}
