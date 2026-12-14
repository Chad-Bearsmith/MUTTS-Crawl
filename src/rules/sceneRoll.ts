// SRD Basics & Dice Rules, Opposed Expertise Skills and Independent
// Skills. Outside combat Crawl uses the published Untrained fallback.
// Difficulty and who may participate are supplied by the scene.
import { random } from '../random.ts'
import { assisting, group, opposedExpertise } from './advancement.ts'
import { rollEffects } from './conditions.ts'
import { untrained } from './rounds.ts'
import { refresh, type Unit } from './runtime.ts'

export type Success = 'double' | 'free' | 'flair' | 'narrative'
export type TrialSpec =
  | { kind: 'group' | 'assist'; members: string[]; lead: string; difficulty: number }
  | { kind: 'opposed'; members: string[]; difficulty: Record<string, number> }
  | { kind: 'solo'; actor: string; difficulty: number }
type Roll = ReturnType<typeof untrained>
export function settleCritical(actor: Unit, roll: Roll, choice?: Success) {
  if (!roll.critical) return
  if (roll.degrees < 0) {
    if (actor.ap > 0) actor.ap--
    else actor.mode = -1
    return
  }
  switch (choice) {
    case 'double':
      roll.degrees *= 2
      return
    case 'flair':
      actor.mode = 1
      return
    case 'free':
    case 'narrative':
      return
    default:
      throw Error('Choose a Critical Success effect')
  }
}
// A Critical decision reuses the staged dice. The caller can replay with
// choices, without spending a condition or advancing the seed twice.
export function sceneRoll(
  prior: Unit[],
  seed: number,
  spec: TrialSpec,
  choices: Record<string, Success> = {}
) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw Error('Invalid seed')
  const field = structuredClone(prior)
  const ids = spec.kind === 'solo' ? [spec.actor] : spec.members
  if (!ids.length || new Set(ids).size !== ids.length || (spec.kind !== 'solo' && ids.length < 2))
    throw Error('Invalid participants')
  const members = ids.map((id) => {
    const u = field.find((t) => t.id === id)
    if (!u || u.removed || u.defeated || (spec.kind === 'group' && u.owner))
      throw Error('Ineligible participant')
    return u
  })
  const next = { rng: seed }
  const rolls: { id: string; roll: Roll }[] = []
  const pending: string[] = []
  function attempt(u: Unit, difficulty: number) {
    const roll = untrained(u, difficulty, random(next, 100) + 1)
    if (roll.critical && roll.degrees >= 0 && !Object.hasOwn(choices, u.id)) pending.push(u.id)
    else settleCritical(u, roll, choices[u.id])
    rolls.push({ id: u.id, roll })
    refresh(u)
  }
  if (spec.kind === 'solo') attempt(members[0], spec.difficulty)
  else if (spec.kind === 'opposed') {
    for (const u of members) attempt(u, spec.difficulty[u.id])
  } else {
    const lead = ids.indexOf(spec.lead)
    if (lead < 0) throw Error('Unknown roller')
    const values = members.map((u) => 25 + rollEffects(u.conditions, [], false).delta)
    const modifier =
      spec.kind === 'group'
        ? group(values, lead) - values[lead]
        : assisting(values.filter((_, i) => i !== lead))
    attempt(members[lead], modifier + spec.difficulty)
  }
  for (const id of Object.keys(choices))
    if (!rolls.some((r) => r.id === id && r.roll.critical && r.roll.degrees >= 0))
      throw Error('Unexpected decision')
  if (pending.length) return { pending, rolls }
  const winners =
    spec.kind === 'opposed'
      ? opposedExpertise(rolls.map(({ id, roll }) => ({ id, ...roll }))).map((w) => w.id)
      : undefined
  return { pending, rolls, field, rng: next.rng, winners, choices: { ...choices } }
}
