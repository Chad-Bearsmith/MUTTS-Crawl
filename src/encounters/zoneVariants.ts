// Families of compatible effects, in the same order as the original source.
// Each axis starts with its original effect (or an empty second slot). A
// column's layout and the number of bodies never influence either draw.
import type { Condition } from '../rules/conditions.ts'
import { bane, boon, boost, hinder, sources, type SourceId } from './zones.ts'

const hidden = boon('Hidden')
const ward = boon('Reduce Bane')
const growth = boon('Amplify Boon')
const exposed = bane('Amplify Bane')
const fading = bane('Reduce Boon')
const answer = boost('Reaction')
const strike = boost('Attack')
const brace = boost('Defend')
const rally = boost('Bolster')
const mend = boost('Recover')
const act = boost('Action')
const late = hinder('Reaction')
const slow = hinder('Action')
const heal = boon('Amplify Recover')
const exhaust = bane('Reduce Recover')

// Only pair roles whose entire cross-product makes sense. Occasional
// single-effect sources keep their anchor even when a companion is drawn.
// A pulse is always fixed. Its companion determines who wants to linger.
const roles: Record<SourceId, [Condition[], Condition[]]> = {
  // Haunted Bells. The ring prompts a response, felt dulls sound, the
  // rope ties up the user's hands and the drowned sing for a sacrifice.
  reply: [[], [ward, rally, mend]],
  hush: [[], [slow, hinder('Bolster'), hinder('Attack')]],
  toll: [[hinder('Bolster'), hinder('Recover')], [boost('Reaction', 10)]],
  echo: [[], [boost('Action', 10), boost('Bolster', 10), boon('Amplify Boon', 10)]],

  // Rootbound Nave. Shelter, fertilisation and regrowth have different
  // costs. Reaching for the sap leaves a specific opening.
  bark: [[], [hidden, mend, ward]],
  pollen: [[mend, heal], [fading]],
  sap: [[], [slow, exposed, hinder('Attack')]],
  briar: [[], [boost('Bolster', 10), boost('Recover', 10), boon('Hidden', 10)]],

  // Broken Wards. Change what gets through the ward or what the
  // inhabitant can channel while its protection is compromised.
  seal: [[], [growth, hidden, boost('Remove')]],
  ink: [[rally], [hinder('Recover')]],
  index: [[boost('Action', 10), boost('Reaction', 10)], [bane('Amplify Bane', 10)]],
  pool: [[boon('Amplify Boon', 10), boost('Recover', 10)], [late]],

  // Steamworks. Time work to the piston, shelter in vapour, or cross
  // boiling water for the protection of its steam.
  jet: [[rally], [heal]],
  mist: [[], [heal, mend, growth]],
  valve: [[hinder('Reaction', 10)], [boon('Reduce Bane', 10)]],
  scald: [[], [boon('Hidden', 10), boost('Defend', 10), boost('Recover', 10)]],

  // Shattered Glass. Hide, focus, intercept or fight by reflection.
  pane: [[], [strike, answer, boost('Radiant')]],
  focus: [[], [late, exposed, fading]],
  shards: [[], [boost('Defend', 10), boon('Hidden', 10), boost('Attack', 10)]],
  mirror: [[boost('Reaction', 10)], [hinder('Attack')]],

  // Chain Hoists. The beat coordinates both halves of a turn. The
  // gantry, weights and chain exchange stability for leverage.
  signal: [[act], [answer]],
  gantry: [[rally], [exhaust]],
  weight: [[], [boost('Action', 10), boost('Defend', 10), boost('Reaction', 10)]],
  haul: [[], [boost('Attack', 10), boost('Bolster', 10), boost('Recover', 10)]],

  // Riverside Plaza, Windmill Hills, Ferry Crossing, Autumn Weir, Ember Foundry.
  parade: [[], [hinder('Recover'), hinder('Remove'), exhaust]],
  awning: [[], [mend, growth, rally]],
  pennants: [[boon('Amplify Boon', 10)], [brace, strike]],
  gust: [[], [late, exposed, fading]],
  rail: [[], [mend, heal, strike]],
  spray: [[], [answer, ward, rally]],
  sluice: [[], [growth, boost('Remove'), heal]],
  eddy: [[rally, heal], [hinder('Defend')]],
  hearth: [[], [growth, boost('Fire'), boost('Remove')]],
  flue: [[], [boon('Amplify Boon', 10), boost('Action', 10), boost('Attack', 10)]],
}

export function effectSlots(id: SourceId) {
  const [a, b] = sources[id].effects
  const [first, second] = roles[id]
  return [
    [a, ...first],
    [b, ...second],
  ] as const
}
export function compose(id: SourceId, draw: (slot: number, size: number) => number) {
  const [a, b] = effectSlots(id)
  const primary = a[draw(0, a.length)]
  const secondary = b[draw(1, b.length)]
  return secondary ? [{ ...primary }, { ...secondary }] : [{ ...primary }]
}
