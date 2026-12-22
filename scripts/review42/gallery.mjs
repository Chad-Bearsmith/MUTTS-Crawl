// Add one top-budget example per original starting partnership to the shared
// review gallery. Reuse the approved Tag formatter and the live purchase path.
import { generateBuild, draft } from '../../src/rules/starters.ts'
import { party } from '../../src/rules/party.ts'
import { bonus } from '../../src/journey/goods.ts'

export const notes = {
  'Salvage the Shot':
    'After a failed matching shot, reclaim a named resource for the owner and give the next Attack Fortune.',
  'Bank the Impact':
    'Turn a successful Defend into fuel for a later Skill. Only offered to an owner with a matching resource and a way to spend it.',
  'Sound the Return': 'A successful Defend sets up the defender’s next Attack.',
  'Stitch the Gap': 'When a wounded ally defends, patch the defender up and try to clear a Bane.',
  'Shelter the Mended':
    'Follow a successful Recover with a defensive Boon and a chance to remove a Bane from the recipient.',
  'Ride the Blessing': 'When an ally receives a Boon, offer movement, a cleanse and Stamina support.',
  'Wash Out the Hex': 'After a Bane lands, try to remove it and reinforce the recipient’s next Defend.',
  'Pick the Guard':
    'Spend a free Reaction opposing an initially successful Defend. Save the owner’s AP for another shot.',
  'Pin to the Bank':
    'Place this fixed battery forward. On an initially successful matching shot, strike the same target within two Zones and try to pin it.',
  'Hold the Ford':
    'Place the barricade near a route the owner can hold. Defend an ally within one Zone and give them a chance to move.',
  'Borrow My Shell':
    'Let the Effigy take a hit. Withdrawing it preserves the damage. Reset repairs it at the end of the scene.',
  'Ashen Exchange':
    'Intercept a hit and reposition an ally. Withdraw and redeploy the Firebird to restore it with Revive.',
  'Drive Them Back': 'Use the partner’s own AP to move an enemy and leave an opening for the owner.',
  'Hide the Trail': 'Use one partner AP to hide up to two targets, including the partner itself.',
}
export function highCards(sample) {
  const used = new Set(),
    extra = []
  for (const x of sample) {
    if (x.key !== 'starter' || used.has(x.plan)) continue
    used.add(x.plan)
    const { seed, choice } = x
    const s = party(generateBuild(seed, choice, false, 'adaptive'), seed)
    s.partners = 'adaptive'
    const ticket = (seed ^ 0x193589) >>> 0,
      tier = 'Mythic Boss'
    const { skill: body, independent: child } = bonus(s, {
      kind: 'Independent',
      seed: ticket,
      tier,
      relief: false,
    })
    const p = child.skills[0]
    extra.push({
      key: 'reward',
      plan: draft(seed)[choice].plan,
      role: p.name,
      seed,
      choice,
      tier,
      ticket,
      body: body.name,
      bodyTags: body.labels,
      bodyTotal: body.total,
      points: body.points,
      own: body.bindings.find((t) => t.id === 'independent.autonomous-n')?.n ?? 0,
      skill: p.labels,
      total: p.total,
      flaws: child.flaws.map((f) => [f.name, f.points, f.magnitude, ...f.labels.slice(1)]),
    })
  }
  return extra
}
