// Review 59 · The creature's seed determines defensive growth after Flaw funding.
// Specialists and stored Builds retain their original purchases.
import { compile, stream, type Purchase } from '../construction.ts'
import type { Binding } from '../library.ts'
import { enemyPlan } from '../enemy.ts'
import type { EnemyPackage } from '../creation.ts'
import { generateProgressiveEnemy } from './progression.ts'
import { lineages, type Plan } from './lineages.ts'
import { boost, luck, n } from './kit.ts'

// Partial variants are used only for offline comparisons. Journeys use the full recipe.
type Study = 'innate' | 'paired' | 'full' | 'manual'
const tag = (id: string): Binding => ({ id })
const has = (s: Purchase, name: string) => s.labels.includes(name)
const knows = (kit: Purchase[], label: string) => kit.some((s) => has(s, label))
const innate = 'unique.innate'
const initial = 'restriction.if-initial-success'
const forced = 'restriction.automatic'
const limited = (b: Binding) => b.id.startsWith('restriction.cooldown-') || b.id === 'unique.n-free'
const use = (s: Purchase) => s.bindings.some((b) => b.id === 'restriction.use-n-x')
const shield = (s: Purchase) => has(s, 'Defend')
const reprice = (p: Purchase, tags: Binding[]) => compile(p.name, p.points, tags)

// Phase shields never cover the same hit, even exactly at a percent boundary.
// The previous techniques, including their payment and wound gates, survive.
function otherPhase(p: Purchase) {
  for (const b of p.bindings) {
    if (b.id === 'restriction.if-wounded') return tag('restriction.if-not-wounded')
    if (b.id === 'restriction.over-n-10-wounded' && b.n! > 1)
      return n('restriction.under-n-10-wounded', b.n! - 1)
    if (b.id === 'restriction.under-n-10-wounded' && b.n! < 9)
      return n('restriction.over-n-10-wounded', b.n! + 1)
  }
}

function defenses(plan: Plan, kit: Purchase[], seed: number, study: Study = 'full') {
  const bp = kit[0].points
  if (bp < 150) return
  const [word, shelter, primary, ...rest] = lineages[plan]
  const armored = shelter === 'shell' || shelter === 'guard'
  const fleeting = primary === 'pounce' || primary === 'flare'
  const r = stream((seed ^ 0x59defe01) >>> 0)
  const trained = r.draw(100) < Math.min(95, (bp - 125) * 0.6 + (armored ? 18 : 0) - (fleeting ? 15 : 0))
  const paired = r.draw(100) < Math.min(90, (bp - 150) * 0.7 + (armored ? 12 : 0))
  const reflex = r.draw(100) < Math.min(65, (bp - 125) * 0.5)
  const support = r.draw(100) < Math.min(80, (bp - 125) * 0.65)
  let i = kit.findIndex(shield)
  // A personal evasion can develop into an active dodge. Retain its timing
  // and movement, so the creature can break contact on a successful attack.
  if (
    i < 0 &&
    study !== 'innate' &&
    study !== 'paired' &&
    trained &&
    shelter === 'escape' &&
    primary === 'stride'
  ) {
    i = kit.findIndex(
      (s) =>
        has(s, 'On Attack') &&
        has(s, 'Reactive') &&
        has(s, 'Move') &&
        has(s, 'Self Only') &&
        has(s, '1 Free') &&
        !has(s, 'Attack')
    )
    if (i >= 0) kit[i] = reprice(kit[i], [...kit[i].bindings, tag('opposition.defend')])
  }
  if (i >= 0) {
    const p = kit[i]
    // A guard purchased for reserve Boons must still consume them. Preserve
    // charge limits, wound restrictions and the delay on Fortune renewal.
    if (trained && has(p, '1 Free') && !use(p) && !has(p, 'Fortune Defend')) {
      const tags = p.bindings.filter((b) => !limited(b))
      tags.push(tag(innate))
      // A cleanse with both kinds of roll support and a payoff for every
      // block can outlast an entire attack plan. Give this new guard a
      // finite stock. Existing Innate and charge purchases stay intact.
      if (
        has(p, 'Remove Bane') &&
        knows(kit, 'On Defend') &&
        knows(kit, 'Boost Defend') &&
        knows(kit, 'Fortune Defend') &&
        !p.bindings.some((b) => b.id === 'restriction.charges')
      )
        tags.push(n('restriction.charges', 6))
      if (has(p, 'Move') && !has(p, 'If Initial Success')) tags.push(tag(initial))
      kit[i] = reprice(p, tags)
    }
    if (study === 'innate') return
    // Spend the final growth purchase only. Never replace a signature, a
    // second attack, or the existing guard to buy the complementary window.
    const gate = otherPhase(p)
    const last = kit.at(-1)!
    const supplier = ['Recover', 'Bolster'].some(
      (label) => has(last, label) && !knows(kit.slice(0, -1), label)
    )
    if (
      !supplier &&
      paired &&
      gate &&
      bp >= 200 &&
      (armored || rest.some((t) => t === 'duel' || t === 'shell')) &&
      last !== kit[i] &&
      !has(last, 'Attack')
    ) {
      const late = gate.id === 'restriction.over-n-10-wounded'
      const name =
        late && plan === 'Kiln' ? 'Bank the Coals' : word + (late ? ' Last Guard' : ' Outer Guard')
      const tags = [
        'function.reaction',
        'trigger.on-attack',
        'restriction.reactive',
        'range.self-only',
        'opposition.defend',
        innate,
        initial,
      ].map(tag)
      tags.push(gate)
      if (late && has(p, 'Remove Bane')) tags.push(tag('effect.bolster'), tag('boon.reduce-bane'))
      else if (late) tags.push(tag('effect.remove-bane'))
      else if (!has(p, 'Move') && shelter === 'escape') tags.push(tag('effect.move'))
      else {
        // The opening block can prepare the wounded counter. A marksman
        // instead protects line of sight, a close fighter its approach.
        const ranged = has(kit[0], 'Any') || has(kit[0], '3')
        const ward = ranged ? 'Blind' : 'Immobile'
        if (!knows(kit, 'Fortune Defend') && !knows(kit, 'Fortune Reaction'))
          tags.push(tag('effect.bolster'), luck('Defend'))
        else if (!knows(kit, 'Reduce ' + ward))
          tags.push(tag('effect.bolster'), { id: 'boon.reduce-x', x: ward })
        else tags.push(tag('unique.lucky'))
      }
      kit[kit.length - 1] = compile(name, bp, tags)
    }
  }
  if (study === 'innate' || study === 'paired') return
  // Only a costless self-guard with no movement, charges, spend or cooldown
  // can become involuntary. A wound gate could open after the triggering
  // hit resolved, wasting a roll and granting an unintended extra rider.
  if (reflex && armored) {
    const j = kit.findIndex(
      (p) =>
        shield(p) &&
        has(p, 'Innate') &&
        !has(p, 'Move') &&
        !use(p) &&
        !p.bindings.some(
          (b) => b.id === 'restriction.charges' || b.id.endsWith('-wounded') || limited(b)
        )
    )
    if (j >= 0) {
      const p = kit[j]
      kit[j] = reprice(p, [
        ...p.bindings,
        ...(has(p, 'If Initial Success') ? [] : [tag(initial)]),
        ...(study === 'manual' ? [] : [tag(forced)]),
      ])
    }
  }
  if (!support) return
  // Develop an existing growth Passive. Avoid weakening the signature's
  // precision and avoid restrictions on the very protection being purchased.
  const j = kit.findIndex(
    (p, k) => k >= 4 && p.fn === 'Passive' && !p.bindings.some((b) => b.id.startsWith('restriction.'))
  )
  if (j < 0) return
  const p = kit[j]
  const passive = kit.filter((s) => s.fn === 'Passive')
  let boon: Binding | undefined
  if (i >= 0 && armored && !knows(kit, 'Fortune Defend') && !knows(passive, 'Fortune Reaction'))
    boon = luck('Defend')
  else if (i < 0 && (shelter === 'mist' || shelter === 'escape') && !knows(kit, 'Hidden') && !fleeting)
    boon = tag('boon.hidden')
  else if (i < 0 && !fleeting && !knows(kit, 'Boost Health')) boon = boost('Health')
  if (boon) kit[j] = reprice(p, [...p.bindings, boon])
}

// Retain the original Flaw roll. A newly available Defend must not change
// which unrelated weaknesses the same seed buys. No growth purchase pays
// for an extra slot, and the full original budget was checked by the builder.
export function generateDefendedEnemy(
  seed: number,
  tier: EnemyPackage,
  study: Study = 'full',
  variedFlaws = true
) {
  const build = generateProgressiveEnemy(seed, tier, undefined, false, variedFlaws)
  const core = build.skills.filter((p) => p.fn !== 'Flaw')
  defenses(enemyPlan(seed), core, seed, study)
  build.skills = [...core, ...build.skills.filter((p) => p.fn === 'Flaw')]
  return build
}
