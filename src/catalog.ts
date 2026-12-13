// Published Core excerpt, SRD 33. See SOURCES.md for source, license and changes.
export const tags = {
  '3': {
    id: 'range.distance-3',
    cost: 5,
    text: 'This Skill can target anyone 3 Combat Zones away.',
  },
  '4': {
    id: 'range.distance-4',
    cost: 5,
    text: 'This Skill can target anyone 4 Combat Zones away.',
  },
  Piercing: {
    id: 'damage.piercing',
    cost: 10,
    text: 'This Skill applies Piercing Damage equal to your Final Degrees of Success.',
  },
  Slashing: {
    id: 'damage.slashing',
    cost: 10,
    text: 'This Skill applies Slashing Damage equal to your Final Degrees of Success.',
  },
  Acid: {
    id: 'damage.acid',
    cost: 10,
    text: 'This Skill applies Acid Damage equal to your Final Degrees of Success.',
  },
  Cold: {
    id: 'damage.cold',
    cost: 10,
    text: 'This Skill applies Cold Damage equal to your Final Degrees of Success.',
  },
  Electric: {
    id: 'damage.electric',
    cost: 10,
    text: 'This Skill applies Electric Damage equal to your Final Degrees of Success.',
  },
  Psychic: {
    id: 'damage.psychic',
    cost: 10,
    text: 'This Skill applies Psychic Damage equal to your Final Degrees of Success.',
  },
  Radiant: {
    id: 'damage.radiant',
    cost: 10,
    text: 'This Skill applies Radiant Damage equal to your Final Degrees of Success.',
  },
  Void: {
    id: 'damage.void',
    cost: 10,
    text: 'This Skill applies Void Damage equal to your Final Degrees of Success.',
  },
  Lucky: {
    id: 'unique.lucky',
    cost: 15,
    text: 'A Skill with this Tag is always rolled with Advantage.',
  },
  '0': {
    id: 'range.same-zone',
    cost: 5,
    text: 'This Skill can target you or anyone in the same Combat Zone.',
  },
  '1': {
    id: 'range.distance-1',
    cost: 5,
    text: 'This Skill can target anyone 1 Combat Zone away.',
  },
  '2': {
    id: 'range.distance-2',
    cost: 5,
    text: 'This Skill can target anyone 2 Combat Zones away.',
  },
  Action: {
    id: 'function.action',
    cost: 10,
    text: 'This Skill is used as an action and costs 1 Action Point to use. [Action] Skills must have at least one Effect and Range Tag. [Action] Skills can only be used on your turn.',
  },
  Reaction: {
    id: 'function.reaction',
    cost: 10,
    text: 'This Skill is used as a reaction and costs 1 Action Point to use. [Reaction] Skills must have at least one Trigger, Opposition/Effect, and Range Tag.',
  },
  Universal: {
    id: 'function.universal',
    cost: 0,
    text: "[Universal] Skills are only rolled during specific circumstances, as noted in the Skill. [Universal] Skills can't have any other Tags. This Tag can't be added or removed.",
  },
  Attack: {
    id: 'effect.attack',
    cost: 5,
    text: 'This Skill is used to Attack a target. [Attack] Skills must include at least one Damage or Bane Tag.',
  },
  'On Attack': {
    id: 'trigger.on-attack',
    cost: 20,
    text: 'This Skill can be triggered by Damage or a Bane being applied, or a Skill using the [Attack] Tag.',
  },
  Defend: {
    id: 'opposition.defend',
    cost: 20,
    text: 'This Skill opposes the Degrees of Success of any Damage, Bane, or Skill using the [Attack] Tag with your Final Degrees of Success.',
  },
  Bludgeoning: {
    id: 'damage.bludgeoning',
    cost: 10,
    text: 'This Skill applies Bludgeoning Damage equal to your Final Degrees of Success.',
  },
  Fire: {
    id: 'damage.fire',
    cost: 10,
    text: 'This Skill applies Fire Damage equal to your Final Degrees of Success.',
  },
  Reactive: {
    id: 'restriction.reactive',
    cost: -10,
    text: 'A [Reaction] Skill with this Tag can only be used if you didn’t initiate the trigger event. Incompatible with [Self-Active].',
  },
  'Self Only': {
    id: 'range.self-only',
    cost: -20,
    text: 'This [Reaction] Skill can only target you, and can’t have any other Range Tags.',
  },
  Flaw: {
    id: 'flaw.function',
    cost: 0,
    text: 'All Flaws have this Flaw Function Tag.',
  },
  'Hinder X': {
    id: 'flaw-bane.hinder-x',
    cost: 5,
    text: 'This Flaw applies Hinder (X specified Skill) with a corresponding Magnitude.',
  },
  'Hinder Initiative': {
    id: 'flaw-bane.hinder-initiative',
    cost: 5,
    text: 'This Flaw applies Hinder Initiative with a corresponding Magnitude. Incompatible with [Permanent].',
  },
} as const
