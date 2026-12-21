import type { Condition } from '../rules/conditions.ts'
import { bane, hinder, type SourceId } from './zones.ts'

// These alternatives occupy an existing hazardous placement. They inherit
// its layout rotation, water dependence, interaction and guardian eligibility.
// A guardian can only get one mild penalty. Elsewhere a second Bane can
// punish a different decision. Use separate roles or distinct effect types.
function hazard(name: string, first: Condition[], second: (Condition | undefined)[] = [undefined]) {
  return { name, first, second }
}
const action = hinder('Action')
const response = hinder('Reaction')
const strike = hinder('Attack')
const guard = hinder('Defend')
const rally = hinder('Bolster')
const mend = hinder('Recover')
const blind = bane('Blind')
const frail = bane('Amplify Bane')
const fade = bane('Reduce Boon')
const exhaust = bane('Reduce Recover')
const pulse = (x: string) => bane('Recurring X', 5, x)

export const hazards: Partial<Record<SourceId, ReturnType<typeof hazard>>> = {
  // Haunted Bells. A missed cue, a snagged bell rope or a toll carried by water.
  hush: hazard('Broken Peal', [response, action]),
  toll: hazard('Tangled Ropes', [action, strike], [guard, response]),
  echo: hazard('Keening Flood', [pulse('Psychic')], [undefined, response, rally, fade]),

  // Rootbound Nave. Spores spoil recovery. Barbs leave a bleeding wound.
  pollen: hazard('Blight Spores', [exhaust, frail]),
  sap: hazard('Rotten Font', [mend, exhaust], [frail, fade]),
  briar: hazard('Drowned Thorns', [pulse('Piercing')], [undefined, guard, exhaust, frail]),

  // Broken Wards. Cracked seals hinder protection or corrupt incoming magic.
  ink: hazard('Fading Script', [fade, rally]),
  index: hazard('Riven Sigil', [frail, fade], [guard, response]),
  pool: hazard('Black Ink', [blind, rally], [frail, exhaust]),

  // Steamworks. Heat and pressure affect footing, sight and healing.
  mist: hazard('Piston Shock', [action, guard]),
  valve: hazard('Steam Leak', [blind], [guard, response, exhaust, fade]),
  scald: hazard('Scalding Drain', [pulse('Fire')], [undefined, blind, guard, exhaust]),

  // Shattered Glass. Reflections spoil aim and falling shards punish delay.
  focus: hazard('Split Lens', [strike, blind]),
  shards: hazard('Razor Shower', [pulse('Slashing')], [undefined, strike, guard, mend]),
  mirror: hazard('False Depths', [blind, strike], [response, frail]),

  // Chain Hoists. A missed step, a falling load or a fouled guard.
  gantry: hazard('Loose Planks', [guard, response]),
  weight: hazard('Falling Iron', [pulse('Bludgeoning')], [undefined, action, response, guard]),
  haul: hazard('Snapped Chain', [guard, response], [action, exhaust]),

  // Overworld hazards remain local to the field that supplied the placement.
  parade: hazard('Loose Cobbles', [guard, strike], [undefined, frail]),
  gust: hazard('Crosswind', [strike, response], [rally, fade]),
  spray: hazard('Salt Spray', [blind], [undefined, guard, mend, frail]),
  eddy: hazard('Undertow', [action, guard], [exhaust, fade]),
  flue: hazard('Cinder Vent', [pulse('Fire')], [action, response, strike, frail]),
}

export function hazardRoll(id: SourceId, draw: (slot: number, size: number) => number) {
  const definition = hazards[id]
  if (!definition) throw Error('No hazard for this placement')
  const { name, first, second } = definition
  const primary = first[draw(0, first.length)]
  const companion = second[draw(1, second.length)]
  return { hazardName: name, effects: companion ? [{ ...primary }, { ...companion }] : [{ ...primary }] }
}
