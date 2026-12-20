import { stream } from '../construction.ts'
import {
  tools,
  type Buy,
  type Shield,
  type Mode,
  type Tag,
  x,
  n,
  at,
  edge,
  focus,
  boost,
  luck,
  free,
  own,
  other,
  notMe,
  self,
  success,
  fail,
  hurt,
  half,
  quick,
  clean,
  hide,
  grant,
  move,
  heal,
  aid,
  cd,
  rest,
  on,
  counter,
} from './kit.ts'

type Engine =
  | 'retort'
  | 'ambush'
  | 'reprisal'
  | 'riposte'
  | 'rush'
  | 'pursuit'
  | 'leap'
  | 'smoke'
  | 'vanish'
  | 'fog'
  | 'blood'
  | 'reserve'
  | 'wellspring'
  | 'cleanse'
  | 'salve'
  | 'parry'
  | 'harvest'
  | 'stitch'
  | 'spite'
  | 'gamble'
  | 'brace'
  | 'rally'
  | 'first'
  | 'shed'
  | 'shift'
  | 'dispel'
  | 'renew'
  | 'remedy'
  | 'burst'
  | 'molt'
  | 'sting'
  | 'reap'
  | 'shelter'
  | 'siphon'
  | 'scavenge'
  | 'plating'
  | 'shake'
type Foe = readonly [string, number, Mode, Shield, Engine, string, string, string, string, string]
// Attunements, shortest reach, signature, guard, engine, four purchases and
// the decision this combination asks of the player. The pitch is review only.
const roster = {
  'Chain Hound': [
    'Piercing/Slashing',
    1,
    'snare',
    'shift',
    'retort',
    'Chain Bite',
    'Iron Ruff',
    'Collar Twist',
    'Backlash',
    'Break the snare before retreating from the bite and close counter.',
  ],
  'Ash Jackal': [
    'Fire/Void',
    1,
    'dust',
    'block',
    'ambush',
    'Soot Breath',
    'Cinder Trail',
    'Crouch Low',
    'Snap Awake',
    'Wound it from beyond its opening pounce before closing through Blind.',
  ],
  'Briar Lobster': [
    'Acid/Piercing',
    1,
    'bleed',
    'cleanse',
    'reprisal',
    'Burr Claw',
    'Salt Barbs',
    'Rinse Shell',
    'Split Carapace',
    'Finish at range once its shell splits or risk a second wound.',
  ],
  'Porcelain Duelist': [
    'Slashing/Radiant',
    2,
    'dent',
    'block',
    'riposte',
    'Glaze Cut',
    'Painted Smile',
    'Cup the Blade',
    'Return Stroke',
    'After a successful parry it can strike back at close range. Make it guard at distance.',
  ],
  'Rush Boar': [
    'Bludgeoning/Piercing',
    1,
    'bind',
    'early',
    'rush',
    'Tusk Lock',
    'Root Deep',
    'Shoulder Roll',
    'Break Cover',
    'Expect concealment when it closes. Press once its early moving guard expires.',
  ],
  'Gutter Kite': [
    'Cold/Slashing',
    2,
    'wind',
    'shift',
    'pursuit',
    'Clip the Sail',
    'Lift',
    'Bank Left',
    'Second Wind',
    'Each successful move stocks Stamina while its strike weakens yours.',
  ],
  'Dune Skipper': [
    'Fire/Bludgeoning',
    1,
    'expose',
    'slip',
    'leap',
    'Sun Kick',
    'Hot Sand',
    'Sidestep',
    'Spring Away',
    'Trade guards at reach to avoid a leap after its strike.',
  ],
  'Wick Wraith': [
    'Void/Fire',
    2,
    'pulse',
    'wound',
    'smoke',
    'Scorch the Wick',
    'Tallow',
    'Smoke Curl',
    'Last Light',
    'It spends its own life to turn on its guard and cover. Wait out the burn.',
  ],
  'Lantern Pike': [
    'Electric/Piercing',
    2,
    'trace',
    'shift',
    'vanish',
    'Guided Barb',
    'Lure',
    'Tail Sweep',
    'Black Water',
    'Answer failed shots before it can renew cover. Disrupt its moving defense.',
  ],
  'Mourning Veil': [
    'Psychic/Void',
    2,
    'curse',
    'cleanse',
    'fog',
    'Quiet Sobs',
    'Long Memory',
    'Dry Tears',
    'Funeral Shroud',
    'A successful curse brings cover. A clean Defend prevents both.',
  ],
  'Salt Bat': [
    'Acid/Slashing',
    1,
    'salt',
    'limited',
    'blood',
    'Salt Cut',
    'Thirst',
    'Wing Wrap',
    'Blood Feast',
    'A lingering cut feeds its recovery. Bait the limited guard then press.',
  ],
  'Cairn Tortoise': [
    'Bludgeoning/Cold',
    1,
    'disarm',
    'cleanse',
    'reserve',
    'Grave Slab',
    'Granite',
    'Stone Door',
    'Buried Spring',
    'Attack strength drops while a wounded shell restores itself. Time a finish.',
  ],
  'Moss Elk': [
    'Cold/Piercing',
    2,
    'snare',
    'early',
    'wellspring',
    'Root Antler',
    'Deep Moss',
    'Bound Away',
    'Forest Rain',
    'It regenerates when wounded. Press after its moving guard expires.',
  ],
  'Scalding Urn': [
    'Fire/Acid',
    1,
    'rip',
    'block',
    'cleanse',
    'Spill Glaze',
    'Pressure Rim',
    'Seal Lid',
    'Boil Clean',
    'A Bane can be washed away after landing. Save another while it cools.',
  ],
  'Tallow Idol': [
    'Radiant/Fire',
    2,
    'expose',
    'last',
    'salve',
    'Hot Seal',
    'Wax Skin',
    'Wax Wall',
    'Melt Shut',
    'It spends AP to heal and cleanse. Press before its late guard opens.',
  ],
  'Shell Fencer': [
    'Piercing/Cold',
    2,
    'doubt',
    'block',
    'parry',
    'Needle Point',
    'Fine Foil',
    'Catch Steel',
    'Reset Stance',
    'Press while its guard cools to deny recovery from a successful parry.',
  ],
  'Marsh Reaper': [
    'Slashing/Void',
    2,
    'bleed',
    'early',
    'harvest',
    'Sickle Moon',
    'Fen Song',
    'Reed Bend',
    'Harvest Breath',
    'Successful cuts heal a wounded reaper. Its mobile guard ends late.',
  ],
  'Pin Cushion': [
    'Piercing/Electric',
    2,
    'tar',
    'shift',
    'stitch',
    'Live Pin',
    'Tight Weave',
    'Tumble',
    'Patch Seam',
    'Movement from a guard can mend it. Stop the roll before committing.',
  ],
  'Smelter Imp': [
    'Fire/Bludgeoning',
    1,
    'pulse',
    'limited',
    'spite',
    'Kick Coals',
    'Heat Sink',
    'Ladle Lid',
    'Spit Sparks',
    'It hurts itself to trigger a wounded surge. Avoid a long exchange.',
  ],
  'Dice Magpie': [
    'Psychic/Piercing',
    2,
    'doubt',
    'slip',
    'gamble',
    'Bad Penny',
    'Black Beak',
    'Pocket Coin',
    'Double Down',
    'It spends a free response on a failed shot. Keep a second defense.',
  ],
  'Gate Ox': [
    'Bludgeoning/Cold',
    1,
    'tar',
    'brace',
    'brace',
    'Trample',
    'Low Horns',
    'Gate Beam',
    'Plant Hooves',
    'A guard strengthens the next one. Attack during a gap or attack its Stamina.',
  ],
  'Brass Cicada': [
    'Psychic/Electric',
    2,
    'wind',
    'cleanse',
    'rally',
    'Piercing Chorus',
    'Wing Case',
    'Fold Wings',
    'Second Chorus',
    'It repairs a poor Stamina roll while attacking yours. Shorten the exchange.',
  ],
  'Gilt Widow': [
    'Acid/Void',
    1,
    'rip',
    'wound',
    'first',
    'Golden Thread',
    'Fine Legs',
    'Tear Silk',
    'Silken Mantle',
    'The first wound trades concealment for a guard. Clear the repeated venom.',
  ],
  'Wax Soldier': [
    'Fire/Slashing',
    1,
    'command',
    'early',
    'shed',
    'Stand Still',
    'Seal of Office',
    'About Turn',
    'Peel Wax',
    'Its order taxes AP. Hit after the early guard fades, then apply a Bane.',
  ],
  'White Heron': [
    'Cold/Slashing',
    3,
    'shatter',
    'block',
    'shift',
    'Shear Magic',
    'White Wings',
    'Fold Neck',
    'Leave the Pond',
    'It can strip a Boon and move on that event. Chase before rebuilding cover.',
  ],
  'Rust Beetle': [
    'Acid/Bludgeoning',
    1,
    'clear',
    'cleanse',
    'dispel',
    'Scour Brass',
    'Patina',
    'Shed Rust',
    'Strip Rivets',
    'Its corrosion makes later removals stronger and a successful strip can shield it. Use direct damage.',
  ],
  'Pearl Mimic': [
    'Radiant/Psychic',
    2,
    'shatter',
    'last',
    'renew',
    'Steal Shine',
    'Lustre',
    'Snap Shut',
    'Polish Pearl',
    'The theft can restore a wound. Keep it outside theft range while its shell hardens.',
  ],
  'Herb Snatcher': [
    'Piercing/Acid',
    2,
    'attrition',
    'limited',
    'remedy',
    'Blight Seed',
    'Bitter Root',
    'Leaf Wrap',
    'Root Tea',
    'It blights your recovery and can answer incoming damage with a healing cleanse.',
  ],
  'Flint Ram': [
    'Fire/Bludgeoning',
    1,
    'expose',
    'block',
    'burst',
    'Spark Horn',
    'Coal Heart',
    'Lower Horns',
    'Kindle',
    'It backs a fresh rush with a free strike boost. Guard the opener.',
  ],
  'Old Husk': [
    'Void/Cold',
    1,
    'doubt',
    'wound',
    'molt',
    'Chill Palm',
    'Dead Weight',
    'Bone Gate',
    'Hollow Skin',
    'Doubt weakens defense while a late shell makes the husk harder to finish.',
  ],
  'Thorn Needle': [
    'Piercing/Slashing',
    2,
    'bleed',
    'shift',
    'sting',
    'Briar Pin',
    'Rose Hook',
    'Coil',
    'Thorn Kiss',
    'Its direct return strike also leaves a wound. Stay beyond its coils.',
  ],
  'Carrion Bell': [
    'Psychic/Void',
    2,
    'wind',
    'last',
    'reap',
    'Hollow Toll',
    'Empty Loft',
    'Bronze Lip',
    'Death Knell',
    'When hurt, it can interrupt a close attack with a toll. Change distance.',
  ],
  'Sand Dollar': [
    'Radiant/Bludgeoning',
    1,
    'pierce',
    'block',
    'shelter',
    'Coin Edge',
    'Grit',
    'Shell Turn',
    'Burrow',
    'A failed guard can hide it. Deliver the next attack before it digs in.',
  ],
  'Sable Lamprey': [
    'Void/Acid',
    1,
    'disarm',
    'shift',
    'siphon',
    'Black Jaw',
    'Wet Hide',
    'Slither',
    'Drink Strength',
    'A landed Bane buys recovery. Stop the bite before spending on a cleanse.',
  ],
  'Bone Collector': [
    'Piercing/Void',
    2,
    'echo',
    'limited',
    'scavenge',
    'Bone Dart',
    'Hollow Reed',
    'Rib Cage',
    'Mend with Bone',
    'A missed dart can mend its thrower. Protect against the delayed wound.',
  ],
  'Iron Anemone': [
    'Cold/Bludgeoning',
    2,
    'snare',
    'wound',
    'plating',
    'Anchor Cord',
    'Lead Root',
    'Clamp',
    'Set in Ice',
    'A rooted target gives it a chance to strengthen defense. Keep moving early.',
  ],
  'Rune Stoat': [
    'Electric/Slashing',
    2,
    'curse',
    'shift',
    'shake',
    'Hex Fang',
    'Static Fur',
    'Roll Aside',
    'Shake Off',
    'A moving guard can shake off a Bane. Wait for the roll to end.',
  ],
  'Moon Runner': [
    'Cold/Void',
    1,
    'trap',
    'scrub',
    'pursuit',
    'Late Freeze',
    'Night Sprint',
    'Slide',
    'Long Stride',
    'It gains Stamina from its advance before the delayed drain arrives.',
  ],
  'Clay Warden': [
    'Bludgeoning/Radiant',
    1,
    'command',
    'mirror',
    'brace',
    'Kneel',
    'Royal Clay',
    'Gate Seal',
    'Harden',
    'The AP tax gives a successful guard time to build another layer.',
  ],
  'Razor Koi': [
    'Slashing/Cold',
    2,
    'rip',
    'shift',
    'leap',
    'Cut Current',
    'Knife Scale',
    'River Turn',
    'Splash Back',
    'It moves after a hit or parry. Avoid trading into the growing cut.',
  ],
  'Coal Viper': [
    'Fire/Acid',
    1,
    'pulse',
    'vanish',
    'reap',
    'Fire Spit',
    'Coiled Ember',
    'Shed Ash',
    'Smolder',
    'Self injury opens an evasive guard and a late counter. Stay outside the coil.',
  ],
  'Hail Drummer': [
    'Cold/Electric',
    2,
    'trap',
    'limited',
    'burst',
    'Slow Thunder',
    'Drum Skin',
    'Catch Rain',
    'Thunderhead',
    'Survive the supported opening before its delayed Stamina penalty.',
  ],
  'Red Banner': [
    'Slashing/Fire',
    1,
    'disarm',
    'early',
    'rally',
    'Cut Pennant',
    'War Cloth',
    'Wheel About',
    'Call the Line',
    'The opening parade protects a weak Stamina roll. Wounds narrow its defense.',
  ],
  'Ink Flood': [
    'Void/Cold',
    1,
    'dust',
    'mirror',
    'siphon',
    'Ink Jet',
    'Deep Ink',
    'Wash Off',
    'Drink Ink',
    'Blind both disrupts aim and can restore the attacker. Use an accurate guard.',
  ],
  'Glass Thorn': [
    'Piercing/Radiant',
    2,
    'expose',
    'last',
    'retort',
    'Prism Point',
    'Hard Light',
    'Facet',
    'Splinter',
    'A close return strike exploits the exposed type. Stay at least two Zones away.',
  ],
  'Tin Mantis': [
    'Slashing/Bludgeoning',
    1,
    'feint',
    'cleanse',
    'riposte',
    'Silent Shears',
    'Oil Joints',
    'Catching Arm',
    'Reversal',
    'Use a Defend against silent shears. A successful parry can turn its blades back.',
  ],
  'Rain Snail': [
    'Cold/Acid',
    2,
    'salt',
    'shift',
    'wellspring',
    'Sour Rain',
    'Wet Trail',
    'Slide Home',
    'Rain Pool',
    'Healing starts after injury. Clear the recurring damage despite the removal penalty.',
  ],
  'Vault Rat': [
    'Piercing/Bludgeoning',
    1,
    'shatter',
    'wound',
    'rush',
    'Pick Lock',
    'Quick Paws',
    'Copper Lid',
    'Run the Wall',
    'It hides on approach and strips a Boon up close. Strike before it reaches you.',
  ],
  'Echo Mask': [
    'Psychic/Radiant',
    3,
    'echo',
    'block',
    'gamble',
    'Second Voice',
    'Hollow Words',
    'Look Away',
    'Third Voice',
    'A failed cast can still get Support. Keep a cleanse for the echo.',
  ],
  'Cinder Crown': [
    'Fire/Electric',
    1,
    'command',
    'brace',
    'fog',
    'Bow Down',
    'Gold Circlet',
    'Flame Halo',
    'Royal Smoke',
    'A successful order raises cover as it taxes your next turn.',
  ],
  'Bog Lantern': [
    'Void/Fire',
    2,
    'attrition',
    'wound',
    'blood',
    'Withering Glow',
    'Fen Gas',
    'Hood Flame',
    'Draw Warmth',
    'It interrupts your healing while using a landed hit to feed its own.',
  ],
  'Copper Swarm': [
    'Electric/Piercing',
    2,
    'dent',
    'early',
    'plating',
    'Copper Rain',
    'One Mind',
    'Scatter',
    'Close Ranks',
    'The opening salvo can weaken your guard while building theirs.',
  ],
  'Cave Spinner': [
    'Acid/Slashing',
    1,
    'bind',
    'limited',
    'cleanse',
    'Knot Silk',
    'Cave Thread',
    'Web Wall',
    'Cut Knots',
    'It binds and can remove a counter-Bane. Spend its limited guard before committing.',
  ],
  'Blue Comet': [
    'Cold/Radiant',
    3,
    'clean',
    'shift',
    'first',
    'Falling Star',
    'Night Sky',
    'Drift',
    'Cross the Sky',
    'It begins hidden with a long shot and can drift on defense. Break cover early.',
  ],
} as const satisfies Record<string, Foe>
export const foeNames = Object.keys(roster) as (keyof typeof roster)[]
export const foeNotes = roster
export function addFoe(plan: string, seed: number, bp: number, buy: Buy) {
  if (!Object.hasOwn(roster, plan)) return false
  const [types, near, mode, shield, engine, attack, training, ward, name] =
    roster[plan as keyof typeof roster]
  const reach = near + stream((seed ^ 0x56388c) >>> 0).draw(2)
  const { type, d, action, reaction, passive, guard, signature } = tools(
    seed,
    bp,
    buy,
    types,
    reach,
    mode,
    attack
  )
  // Back the non-attack roll that connects this package. A riposte and a
  // ranged shot share their damage type, including both Boost and Fortune.
  const fourth = (...t: Tag[]) => reaction(name, t[0], ...t.slice(1))
  const follow = (trigger: Tag, ...t: Tag[]) => fourth(trigger, own, success, self, free, ...t)
  const home = (trigger: Tag, ...t: Tag[]) => follow(trigger, notMe, ...t)
  const healing = [
    'blood',
    'remedy',
    'reserve',
    'salve',
    'parry',
    'harvest',
    'stitch',
    'renew',
    'siphon',
    'scavenge',
  ]
  const assisting = ['gamble', 'rally', 'burst']
  const counters = ['retort', 'ambush', 'reprisal', 'riposte', 'sting', 'reap']
  const second = healing.includes(engine)
    ? boost('Recover')
    : assisting.includes(engine)
      ? boost('Support')
      : counters.includes(engine) || engine === 'spite'
        ? luck('Defend')
        : ['first', 'wellspring', 'molt', 'shed', 'shake', 'cleanse', 'leap'].includes(engine)
          ? boost('Stamina')
          : boost('Bolster')
  signature()
  passive(training, focus(type), edge(type), boost('Defend'), second)
  guard(ward, shield)
  switch (engine) {
    case 'retort':
      fourth(...counter, d, ...at(1), free, cd)
      break
    case 'ambush':
      fourth(...counter, d, ...at(1), n('restriction.under-n-10-wounded', 4), free, rest)
      break
    case 'reprisal':
      fourth(...counter, d, ...at(2), hurt, free, cd)
      break
    case 'riposte':
      fourth(
        'trigger.on-defend',
        own,
        success,
        'unique.dynamic',
        'effect.attack',
        d,
        ...at(1),
        free,
        rest
      )
      break
    case 'sting':
      fourth(...counter, d, x('bane.recurring-x', type), ...at(1), free, rest)
      break
    case 'reap':
      fourth(...counter, d, ...at(2), half, free, cd)
      break
    case 'rush':
      follow('trigger.on-move', grant, hide, cd)
      break
    case 'pursuit':
      follow('trigger.on-move', grant, boost('Stamina'), luck('Move'), cd)
      break
    case 'leap':
      home(on(type), move, clean, grant, boost('Move'))
      break
    case 'smoke':
      home(on(type), grant, hide, hurt, cd)
      break
    case 'vanish':
      fourth(on(type), own, fail, notMe, grant, hide, self, free, rest)
      break
    case 'fog':
      home('trigger.on-bane', grant, hide, cd)
      break
    case 'blood':
      home(on(type), heal, hurt, cd)
      break
    case 'reserve':
      action(name, heal, 'range.self', half, rest)
      break
    case 'wellspring':
      passive(name, 'boon.regenerate', hurt, 'boon.reduce-remove-boon')
      break
    case 'cleanse':
      fourth('trigger.on-bane', other, success, self, free, clean, grant, boost('Stamina'), rest)
      break
    case 'salve':
      action(name, heal, clean, 'range.self', hurt, rest)
      break
    case 'parry':
      follow('trigger.on-defend', heal, hurt, cd)
      break
    case 'harvest':
      home(on(type), heal, clean, hurt, rest)
      break
    case 'stitch':
      follow('trigger.on-move', heal, hurt, cd)
      break
    case 'spite':
      passive(name, hurt, boost('Stamina'), luck('Stamina'), quick)
      break
    case 'gamble':
      fourth(on(type), own, notMe, 'restriction.if-initial-failure', self, aid, free, cd)
      break
    case 'brace':
      follow('trigger.on-defend', grant, luck('Defend'), boost('Stamina'), rest)
      break
    case 'rally':
      fourth('trigger.on-stamina', own, aid, free, self, 'restriction.if-initial-failure')
      break
    case 'first':
      passive(name, hide, quick, 'restriction.if-not-wounded')
      break
    case 'shed':
      fourth('trigger.on-damage', other, self, success, free, clean, move, rest)
      break
    case 'shift':
      home('trigger.on-remove-boon', move, grant, boost('Stamina'), cd)
      break
    case 'dispel':
      home('trigger.on-remove-boon', clean, grant, luck('Defend'), cd)
      break
    case 'renew':
      home('trigger.on-remove-boon', heal, hurt, cd)
      break
    case 'remedy':
      fourth('trigger.on-damage', other, self, success, hurt, free, heal, clean, rest)
      break
    case 'burst':
      fourth('trigger.on-attack', own, notMe, aid, self, free, n('restriction.under-n-10-wounded', 7))
      break
    case 'molt':
      passive(name, half, hide, luck('Defend'), 'boon.reduce-remove-boon')
      break
    case 'shelter':
      fourth('trigger.on-defend', own, fail, self, free, grant, hide, cd)
      break
    case 'siphon':
      home('trigger.on-bane', heal, hurt, rest)
      break
    case 'scavenge':
      fourth(on(type), own, notMe, fail, self, free, heal, hurt, cd)
      break
    case 'plating':
      home('trigger.on-bane', grant, luck('Defend'), boost('Stamina'), cd)
      break
    case 'shake':
      follow('trigger.on-move', clean, grant, luck('Defend'), cd)
      break
  }
  return true
}
