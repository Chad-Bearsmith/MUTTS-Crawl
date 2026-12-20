// Profile identity and Skill vocabulary are authored together. The seed rolls
// one of two attunements and reaches and prices every reference consistently.
import { compile } from '../construction.ts'
import type { Build } from '../build.ts'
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
  recur,
} from './kit.ts'

type Part =
  | 'step'
  | 'advance'
  | 'sail'
  | 'trail'
  | 'draft'
  | 'wake'
  | 'dodge'
  | 'bandage'
  | 'brace'
  | 'lunge'
  | 'dive'
  | 'swap'
  | 'rush'
  | 'dash'
  | 'bite'
  | 'riposte'
  | 'reprisal'
  | 'retreat'
  | 'shell'
  | 'reflect'
  | 'thorn'
  | 'bless'
  | 'smoke'
  | 'regen'
  | 'mend'
  | 'poultice'
  | 'rouse'
  | 'bracelet'
  | 'leech'
  | 'last'
  | 'boil'
  | 'rescue'
  | 'fog'
  | 'weave'
  | 'timing'
  | 'luck'
  | 'hope'
  | 'sing'
  | 'ward'
  | 'cut'
  | 'late'
  | 'reveal'
  | 'feast'
  | 'lure'
  | 'ash'
  | 'stoke'
  | 'plant'
  | 'dew'
  | 'bank'
  | 'spend'
  | 'cast'
  | 'rushStock'
  | 'spirit'
  | 'sap'
  | 'renewal'
  | 'sapling'
  | 'counterspell'
  | 'healstep'
  | 'reclaim'
  | 'snatch'
type Voice = 'screen' | 'escort' | 'signal' | 'chorus' | 'comfort'
type Profile = readonly [
  string,
  number,
  Mode,
  Shield,
  Part | Voice,
  Part,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
]
const roster = {
  'Kite Courier': [
    'Electric/Slashing',
    2,
    'wind',
    'shift',
    'step',
    'draft',
    'Cut the Line',
    'Tail Fin',
    'Run the Ridge',
    'Catch a Gust',
    'Copper String',
    'Crosswind',
    'Open with a free stride. Moving can boost Stamina while the line hinders the rival’s next Stamina roll.',
  ],
  'Salt Skater': [
    'Cold/Slashing',
    1,
    'bleed',
    'shift',
    'sail',
    'trail',
    'Edge of Frost',
    'Bank Turn',
    'Ice Road',
    'White Spray',
    'Thin Ice',
    'Wake Lines',
    'Skate into reach under cover, then let the cut work while you evade.',
  ],
  'Bell Jumper': [
    'Radiant/Bludgeoning',
    1,
    'command',
    'block',
    'advance',
    'wake',
    'Stand Aside',
    'Bronze Guard',
    'Leap the Rail',
    'Bell Echo',
    'Clear Ring',
    'Long Chime',
    'Trade the bell’s command for time to move and strengthen the next guard.',
  ],
  'Canyon Guide': [
    'Piercing/Fire',
    2,
    'snare',
    'slip',
    'dash',
    'bandage',
    'Cliff Pin',
    'Swing Clear',
    'Quick Descent',
    'Trail Medicine',
    'Sure Foot',
    'Red Rope',
    'Pin the enemy at range. After injury, a successful move gives you a chance to heal.',
  ],
  'Veil Fisher': [
    'Void/Cold',
    2,
    'tar',
    'shift',
    'dive',
    'dodge',
    'Cast Wide',
    'Roll the Net',
    'Deep Dive',
    'Silk Float',
    'Deep Current',
    'Slack Water',
    'Tangle pursuit and use a successful guard to disappear while withdrawing.',
  ],
  'Rain Runner': [
    'Electric/Cold',
    1,
    'expose',
    'shift',
    'step',
    'lunge',
    'Flash Flood',
    'Skip Stone',
    'Cross Rapids',
    'Water Hammer',
    'Fast Current',
    'Surging Foam',
    'Close for a free same-element strike after moving, then exploit exposure.',
  ],
  'Moor Strider': [
    'Acid/Piercing',
    2,
    'dent',
    'early',
    'swap',
    'brace',
    'Bog Tooth',
    'Vault Bog',
    'Mist Trail',
    'Root Shield',
    'Still Reeds',
    'Bog Light',
    'Slip into the fog at deployment and reinforce defense when the opening guard expires.',
  ],
  'Crane Archer': [
    'Piercing/Radiant',
    3,
    'shatter',
    'shift',
    'rush',
    'healstep',
    'Split Plume',
    'Feather Fan',
    'Spring Back',
    'Soft Landing',
    'Longbow',
    'High Air',
    'A successful Boon-stripping shot opens a move. A successful move can heal you.',
  ],
  'Blacksmith’s Heir': [
    'Fire/Bludgeoning',
    1,
    'dent',
    'cleanse',
    'riposte',
    'shell',
    'Peen',
    'Anvil Face',
    'Return Blow',
    'Work Harden',
    'Smith’s Eye',
    'Iron Grain',
    'A parry can both return the blow and reinforce the next defense. Stay close.',
  ],
  'Moon Fencer': [
    'Radiant/Slashing',
    1,
    'doubt',
    'brace',
    'bite',
    'retreat',
    'Crescent Cut',
    'Lunar Arc',
    'Low Moon',
    'Cloud Bank',
    'Night Watch',
    'First Quarter',
    'Counter a close attacker, then find cover if the parry fails.',
  ],
  'Rook Keeper': [
    'Piercing/Psychic',
    2,
    'snare',
    'block',
    'reprisal',
    'mend',
    'Pin Feather',
    'Wing Wall',
    'Cornered Rook',
    'Set the Wing',
    'Nest Guard',
    'High Roost',
    'Root an attacker inside counter range. Healing costs the wounded counter window.',
  ],
  'Mirror Monk': [
    'Psychic/Radiant',
    2,
    'feint',
    'mirror',
    'reflect',
    'bless',
    'Quiet Palm',
    'Shining Glass',
    'Turn the Glass',
    'Still Mind',
    'Empty Hand',
    'Clear Heart',
    'Spend life on a quiet strike. Answer incoming Banes with a return strike and mend after guarding.',
  ],
  'Lantern Eel': [
    'Electric/Void',
    1,
    'pulse',
    'vanish',
    'thorn',
    'leech',
    'Live Wire',
    'Slip Knot',
    'Electric Skin',
    'Draw Current',
    'River Coil',
    'Storm Heart',
    'Spend life to open the slipping guard. Feed on successful hits and retaliate when hurt.',
  ],
  'Thicket Cook': [
    'Acid/Fire',
    1,
    'rip',
    'cleanse',
    'bite',
    'poultice',
    'Scald',
    'Pan Lid',
    'Hot Oil',
    'Wild Broth',
    'Bankside Oven',
    'Kitchen Garden',
    'Season a target with lingering exposure. Retaliate in close or spend a turn on a stronger cure.',
  ],
  'Wake Sentinel': [
    'Cold/Bludgeoning',
    2,
    'trap',
    'early',
    'reveal',
    'last',
    'Late Tide',
    'Float Wall',
    'Break the Wave',
    'Second Watch',
    'Locked Oar',
    'Cold Depths',
    'Recover after the opening guard weakens and answer the enemy’s Stamina roll.',
  ],
  'Shrine Fox': [
    'Void/Fire',
    2,
    'curse',
    'slip',
    'snatch',
    'smoke',
    'Foxfire',
    'Brush Tail',
    'Steal Luck',
    'False Shrine',
    'Shrine Bells',
    'Paper Tails',
    'A successful curse brings concealment and a chance to remove a Boon.',
  ],
  'Kiln Doctor': [
    'Fire/Acid',
    2,
    'salt',
    'cleanse',
    'mend',
    'rouse',
    'Caustic Ember',
    'Leather Mitt',
    'Cooling Clay',
    'Rouse the Fire',
    'Low Flame',
    'Red Earth',
    'Sustain a difficult wound on the enemy and turn your own cure into Stamina.',
  ],
  'Amber Host': [
    'Radiant/Piercing',
    2,
    'bleed',
    'wound',
    'regen',
    'fog',
    'Amber Needle',
    'Seal in Resin',
    'Living Resin',
    'Dust Cloud',
    'Pollen',
    'Amber Light',
    'Repeated damage buys time for regeneration. A missed needle can still hide you.',
  ],
  Undertow: [
    'Cold/Void',
    1,
    'wind',
    'limited',
    'leech',
    'rescue',
    'Drag Below',
    'Foam Shield',
    'Take Breath',
    'Last Bubble',
    'Dark Water',
    'Held Breath',
    'Steal life on a hit. If a blow gets through, spend a limited rescue on yourself.',
  ],
  'Fire Eater': [
    'Fire/Radiant',
    1,
    'pulse',
    'last',
    'boil',
    'weave',
    'Eat Coals',
    'Coal Bed',
    'Warm Blood',
    'Spin Smoke',
    'Steady Glow',
    'Banked Heat',
    'Self damage powers a wounded state. A subsequent hit can heal and lead to cover.',
  ],
  'Grave Gardener': [
    'Void/Acid',
    2,
    'echo',
    'wound',
    'plant',
    'dew',
    'Bury Seed',
    'Bone Fence',
    'Grave Bloom',
    'Morning Dew',
    'Loam',
    'Stone Flowers',
    'Store a bloom on a hit. Spend it to recover or save it for the next wound.',
  ],
  'Plague Mask': [
    'Acid/Psychic',
    2,
    'attrition',
    'limited',
    'feast',
    'hope',
    'Bitter Drop',
    'Wax Seal',
    'Take a Sample',
    'New Remedy',
    'Night Study',
    'First Aid',
    'A successful Bitter Drop can heal you. On a miss, clear a Bane and bolster Stamina.',
  ],
  Glassblower: [
    'Fire/Slashing',
    1,
    'disarm',
    'mirror',
    'bracelet',
    'reclaim',
    'Glass Rain',
    'Glass Dome',
    'Hot Glass',
    'Recast',
    'White Heat',
    'Soft Sand',
    'Recover and clear Banes in one purchase. A cleanse can turn discarded glass into protection.',
  ],
  'Pilgrim Ox': [
    'Bludgeoning/Radiant',
    1,
    'bind',
    'cleanse',
    'poultice',
    'sail',
    'Stone Yoke',
    'Oak Beam',
    'Roadside Rest',
    'Set the Pace',
    'Sure Steps',
    'Deep Furrow',
    'Advance under a guard bonus, hold the opponent close and heal on a quiet turn.',
  ],
  'Coin Diver': [
    'Piercing/Cold',
    2,
    'shatter',
    'early',
    'bank',
    'spend',
    'Pry Loose',
    'Silver Disc',
    'Pocket Silver',
    'Buy Time',
    'Old Coins',
    'Lucky Find',
    'A successful Pry Loose banks silver. Cash it out for cover and Stamina after your early guard fades.',
  ],
  'Tea Brewer': [
    'Acid/Fire',
    2,
    'wind',
    'block',
    'stoke',
    'dew',
    'Bitter Tea',
    'Cup Rim',
    'Steep',
    'Drink Slowly',
    'Slow Pour',
    'Warm Pot',
    'Prepare a reserve before injury. Drinking from it cleanses and heals while the tea weakens Stamina.',
  ],
  'Ash Weaver': [
    'Void/Fire',
    2,
    'echo',
    'shift',
    'ash',
    'cast',
    'Black Spark',
    'Smoke Fold',
    'Catch Ash',
    'Draw the Curtain',
    'Ash Silk',
    'Long Fuse',
    'A miss gathers ash for an evasive veil while an accurate shot leaves a delayed wound.',
  ],
  Wheelwright: [
    'Bludgeoning/Slashing',
    1,
    'expose',
    'shift',
    'rushStock',
    'spirit',
    'Thrown Rim',
    'Spoke Guard',
    'Turn the Wheel',
    'Spare Axle',
    'Hub',
    'Shod Wheel',
    'Move to bank momentum. Spend it on a free Support Reaction when attacking an exposed target.',
  ],
  'Honey Knife': [
    'Piercing/Slashing',
    1,
    'bleed',
    'block',
    'plant',
    'spirit',
    'Hive Sting',
    'Honeycomb',
    'Fill the Comb',
    'Call the Swarm',
    'Wax Edge',
    'Sweet Sap',
    'A hit stocks the next strike. Keep cutting to maintain the supply.',
  ],
  'Coal Broker': [
    'Fire/Psychic',
    2,
    'pulse',
    'wound',
    'stoke',
    'spend',
    'Burn Credit',
    'Black Ledger',
    'Count Coals',
    'Cash Out',
    'Red Ink',
    'Heavy Purse',
    'Spend life on pressure or convert a prepared reserve into protection before the next trade.',
  ],
  'Ink Smuggler': [
    'Void/Acid',
    2,
    'doubt',
    'brace',
    'ash',
    'dew',
    'Ink Blot',
    'Fold Paper',
    'Bottle a Mistake',
    'Wash Clean',
    'Fine Nib',
    'Rag Paper',
    'Failed casts pay for a healing wash. Successful ones make further defense less reliable.',
  ],
  Millwright: [
    'Piercing/Electric',
    1,
    'tar',
    'shift',
    'rushStock',
    'cast',
    'Jam the Gear',
    'Flywheel',
    'Store Motion',
    'Trip the Brake',
    'Gear Teeth',
    'Mill Race',
    'Lock down the foe and turn movement into a stored escape.',
  ],
  'Riddle Teller': [
    'Psychic/Radiant',
    2,
    'command',
    'cleanse',
    'timing',
    'luck',
    'Answer Me',
    'Change Subject',
    'Second Guess',
    'Hint',
    'Quick Wit',
    'Silver Tongue',
    'Rescue a failed command with free Support. An unsalvaged failure strengthens the next try.',
  ],
  'Quiet Judge': [
    'Radiant/Void',
    2,
    'shatter',
    'brace',
    'counterspell',
    'renewal',
    'Read Verdict',
    'Closed Book',
    'Stay the Cure',
    'Take Counsel',
    'Clear Voice',
    'Case Law',
    'Remove a Boon and oppose a restorative roll for free. A parry buys fresh Stamina.',
  ],
  'Sundial Keeper': [
    'Radiant/Fire',
    3,
    'trap',
    'early',
    'sing',
    'late',
    'Long Shadow',
    'Morning Dial',
    'Noon Chorus',
    'Twilight',
    'Fine Lines',
    'High Sun',
    'Repair a failed Stamina roll early and rely on late regeneration after the guard fades.',
  ],
  'Hollow Flute': [
    'Psychic/Cold',
    1,
    'dust',
    'shift',
    'ward',
    'bandage',
    'Dull Senses',
    'Reed Slip',
    'Low Drone',
    'Breathe In',
    'Hollow Reed',
    'River Wind',
    'Raise cover on a successful Stamina roll. A moving guard can repair injury.',
  ],
  'Salt Marshal': [
    'Cold/Bludgeoning',
    2,
    'command',
    'slip',
    'cut',
    'bless',
    'Lay Down Arms',
    'Crossed Staff',
    'Seize Goods',
    'Field Ration',
    'Brass Seal',
    'March Order',
    'A landed command can strip a Boon. Heal from the next successful defense.',
  ],
  'Cloud Scribe': [
    'Electric/Psychic',
    3,
    'echo',
    'limited',
    'sing',
    'lure',
    'Storm Letter',
    'Folded Page',
    'Call Thunder',
    'Ink Cloud',
    'Fine Script',
    'Quiet Sky',
    'Protect a poor Stamina roll and hide on a strong one while a delayed storm gathers.',
  ],
  'Bark Tanner': [
    'Acid/Bludgeoning',
    1,
    'salt',
    'scrub',
    'sap',
    'sapling',
    'Strip Bark',
    'Thick Leather',
    'Draw Sap',
    'Grow Bark',
    'Tight Stitch',
    'Spring Hide',
    'Landing a Bane can mend a wound. Recovery turns into reinforced defense.',
  ],
  'Beacon Thief': [
    'Electric/Void',
    2,
    'shatter',
    'block',
    'rush',
    'trail',
    'Quench Light',
    'Hood Lantern',
    'Run Dark',
    'Vanish in Fog',
    'Night Road',
    'Lost Wick',
    'Turn a stripped Boon into movement, then trade the movement for cover.',
  ],
  'Drum Major': [
    'Psychic/Bludgeoning',
    2,
    'dent',
    'block',
    'chorus',
    'mend',
    'Drum Roll',
    'Round Shield',
    'Patter',
    'March in Time',
    'Bandmaster',
    'Steady Beat',
    'Patter can answer a hit with Stamina and defensive support for free. Save AP for a strike or a cure.',
  ],
  'Rope Maker': [
    'Slashing/Piercing',
    2,
    'snare',
    'shift',
    'escort',
    'poultice',
    'Snag',
    'Spool',
    'Hitch',
    'Tow Line',
    'Hemp Twist',
    'Coiled Cord',
    'Hitch can pull a wounded owner clear after an incoming hit. Keep the enemy pinned.',
  ],
  'Sun Shepherd': [
    'Radiant/Fire',
    3,
    'expose',
    'block',
    'signal',
    'mend',
    'Sun Mark',
    'Shade Cloth',
    'Wisp',
    'Flare',
    'Beacon Hill',
    'Warm Fleece',
    'Wisp can strengthen a marked shot and leave a matching exposure for the next one.',
  ],
  'Bone Piper': [
    'Void/Psychic',
    2,
    'curse',
    'cleanse',
    'comfort',
    'poultice',
    'Mourn',
    'Rib Cage',
    'Rattle',
    'Binding Song',
    'Bone Song',
    'Small Mercies',
    'Rattle answers a successful curse with a healing cleanse. The owner keeps a separate cure.',
  ],
  'Reef Keeper': [
    'Cold/Acid',
    1,
    'disarm',
    'slip',
    'screen',
    'mend',
    'Foam Jet',
    'Shell Guard',
    'Crest',
    'Sea Wall',
    'Bright Reef',
    'Tide Pool',
    'Crest can defend and move the owner when targeted. Weaken repeated attacks and keep Crest close.',
  ],
} as const satisfies Record<string, Profile>
export const playerNotes = roster
const children = ['screen', 'escort', 'signal', 'chorus', 'comfort']
const stores = ['bank', 'ash', 'plant', 'stoke', 'rushStock']
function family(a: string, choices: Record<string, string[]>) {
  for (const [key, list] of Object.entries(choices)) if (list.includes(a)) return key
  return a
}
function profile(p: Profile): readonly [string, string, string, readonly number[]] {
  const [, reach, mode, guard, lead, payoff] = p
  const open = family(mode, {
    pressure: ['wind', 'curse', 'disarm', 'dust'],
    mark: ['dent', 'doubt', 'expose', 'snare', 'tar', 'bind'],
    risk: ['pulse'],
    gather: ['bleed', 'salt', 'rip'],
    forecast: ['trap', 'echo'],
    dispel: ['shatter', 'attrition'],
  })
  const protection = children.includes(lead)
    ? 'partner'
    : stores.includes(lead)
      ? 'stock'
      : family(guard, {
          cover: ['shift', 'slip', 'early', 'vanish'],
          guard: ['cleanse', 'brace', 'block', 'mirror', 'scrub', 'limited'],
          recover: ['wound', 'last'],
        })
  const pivot = family(payoff, {
    spend: ['dew', 'cast', 'spirit', 'spend'],
    movement: ['dash', 'sail', 'lunge', 'trail', 'wake', 'healstep'],
    stamina: ['draft', 'rouse', 'renewal', 'lure'],
    recover: ['mend', 'bless', 'bandage', 'poultice', 'leech', 'rescue', 'hope', 'late'],
    cover: ['retreat', 'shell', 'smoke', 'brace', 'fog', 'weave', 'reclaim', 'sapling'],
  })
  return [open, protection, pivot, [reach, reach + 1]]
}
export const additions = Object.fromEntries(
  Object.entries(roster).map(([k, p]) => [k, profile(p)])
) as Record<keyof typeof roster, ReturnType<typeof profile>>
const roll = (part: string) =>
  family(part, {
    Move: ['step', 'advance', 'sail', 'dash', 'dive', 'swap', 'rush', 'shift', 'escort'],
    Recover: [
      'bandage',
      'mend',
      'poultice',
      'bracelet',
      'leech',
      'boil',
      'rescue',
      'bless',
      'feast',
      'dew',
      'sap',
      'healstep',
      'comfort',
      'last',
    ],
    Attack: ['lunge', 'bite', 'riposte', 'reprisal', 'thorn', 'reflect'],
    Support: ['timing', 'sing', 'spirit', 'signal'],
    Oppose: ['counterspell', 'reveal'],
    'Remove Boon': ['cut', 'snatch'],
    Defend: ['screen', 'regen', 'late'],
  })
export function addStarter(
  plan: string,
  seed: number,
  reach: number,
  buy: Buy,
  childrenOut: Build['independent']
) {
  if (!Object.hasOwn(roster, plan)) return false
  const [types, , mode, shield, first, second, attack, ward, left, right, expert, school] =
    roster[plan as keyof typeof roster]
  const { type, d, r, passive, action, reaction, guard, reserve, signature } = tools(
    seed,
    100,
    buy,
    types,
    reach,
    mode,
    attack
  )
  const child = children.includes(first)
  const stock = (
    {
      bank: 'Silver',
      ash: plan === 'Ash Weaver' ? 'Ash' : 'Ink',
      plant: 'Nectar',
      stoke: 'Heat',
      rushStock: 'Momentum',
    } as Record<string, string>
  )[first]
  const use = (cost: number) => ({ id: 'restriction.use-n-x', n: cost, x: stock })
  const gain = { id: 'boon.z-boon', z: stock }
  if (mode === 'feint')
    action(
      attack,
      'effect.attack',
      d,
      ...at(reach),
      'unique.unreactable',
      n('restriction.draining-n', 6)
    )
  else signature()
  if (child)
    buy(
      left,
      'function.independent',
      first === 'screen' || first === 'escort' ? 'independent.anchored' : 'independent.detached'
    )
  guard(ward, shield, child ? ['unique.shared'] : [])
  function part(key: Part, name: string) {
    const react = (trigger: Tag, ...tags: Tag[]) => reaction(name, trigger, ...tags)
    const response = (trigger: Tag, ...tags: Tag[]) => react(trigger, own, success, self, free, ...tags)
    const landed = (trigger: Tag, ...tags: Tag[]) => response(trigger, notMe, ...tags)
    const woundHeal = (trigger: Tag, ...tags: Tag[]) => response(trigger, heal, hurt, ...tags)
    const walk = (...tags: Tag[]) => action(name, move, 'range.self', ...tags)
    const respond = (trigger: Tag, ...tags: Tag[]) => react(trigger, other, self, success, free, ...tags)
    const miss = (...tags: Tag[]) => react(on(type), own, notMe, fail, free, self, ...tags)
    const stockUp = (trigger: Tag, ...tags: Tag[]) =>
      react(trigger, own, success, self, grant, gain, 'unique.innate', ...tags)
    const spend = (...tags: Tag[]) => action(name, ...tags, 'range.self', use(1), cd)
    switch (key) {
      case 'step':
        walk(free, cd, clean)
        break
      case 'advance':
        walk(grant, boost('Attack'), 'unique.deployment', cd)
        break
      case 'sail':
        walk(grant, boost('Defend'), 'unique.deployment', cd)
        break
      case 'trail':
        response('trigger.on-move', grant, hide, cd)
        break
      case 'draft':
        response('trigger.on-move', grant, boost('Stamina'), luck('Move'), cd)
        break
      case 'wake':
        response('trigger.on-move', grant, luck('Defend'), clean, cd)
        break
      case 'dodge':
        response('trigger.on-defend', grant, hide, rest)
        break
      case 'bandage':
        woundHeal('trigger.on-move', clean, rest)
        break
      case 'dive':
        walk(grant, hide, free, rest)
        break
      case 'brace':
        action(name, grant, boost('Defend'), luck('Defend'), 'range.self', hurt, free, rest)
        break
      case 'lunge':
        react(
          'trigger.on-move',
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
      case 'swap':
        walk(grant, hide, 'unique.deployment', rest)
        break
      case 'rush':
        landed('trigger.on-remove-boon', move, clean, grant, boost('Move'))
        break
      case 'dash':
        walk(clean, grant, boost('Defend'), free, rest)
        break
      case 'bite':
        react(counter[0], ...counter.slice(1), d, ...at(1), free, cd)
        break
      case 'riposte':
        react(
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
      case 'reprisal':
        react(counter[0], ...counter.slice(1), d, ...at(2), hurt, free, cd)
        break
      case 'retreat':
        react('trigger.on-defend', own, fail, self, free, grant, hide, cd)
        break
      case 'shell':
        response('trigger.on-defend', grant, luck('Defend'), boost('Stamina'), cd)
        break
      case 'reflect':
        react(
          'trigger.on-bane',
          other,
          'restriction.if-targeted',
          'restriction.source-only',
          'effect.attack',
          d,
          ...at(2),
          free,
          cd
        )
        break
      case 'thorn':
        react(counter[0], ...counter.slice(1), d, recur(type), ...at(1), hurt, free, rest)
        break
      case 'bless':
        woundHeal('trigger.on-defend', cd)
        break
      case 'smoke':
        landed('trigger.on-bane', grant, hide, cd)
        break
      case 'regen':
        passive(name, 'boon.regenerate', hurt, 'boon.reduce-remove-boon')
        break
      case 'mend':
        action(name, heal, clean, ...(child ? at(2) : ['range.self']), rest)
        break
      case 'poultice':
        action(
          name,
          heal,
          clean,
          ...(child ? at(1) : ['range.self']),
          n('restriction.charges', r.pick([3, 4, 5]))
        )
        break
      case 'rouse':
        response('trigger.on-recover', grant, boost('Stamina'), boost('Attack'), cd)
        break
      case 'bracelet':
        action(name, heal, clean, 'range.self', hurt, cd)
        break
      case 'leech':
        landed(on(type), heal, hurt, cd)
        break
      case 'last':
        action(name, heal, clean, 'range.self', half, free, rest)
        break
      case 'boil':
        landed(on(type), heal, clean, hurt, rest)
        break
      case 'rescue':
        respond('trigger.on-damage', heal, half, n('restriction.charges', 8))
        break
      case 'fog':
        miss(grant, hide, cd)
        break
      case 'weave':
        response('trigger.on-recover', grant, hide, cd)
        break
      case 'timing':
        react(on(type), own, notMe, 'restriction.if-initial-failure', aid, self, free, cd)
        break
      case 'luck':
        miss(grant, boost('Attack'), luck('Attack'))
        break
      case 'hope':
        miss(clean, grant, boost('Stamina'), cd)
        break
      case 'sing':
        react('trigger.on-stamina', own, 'restriction.if-initial-failure', aid, free, self)
        break
      case 'ward':
        response('trigger.on-stamina', grant, hide, rest)
        break
      case 'cut':
      case 'snatch':
        react(
          'trigger.on-bane',
          own,
          notMe,
          success,
          'restriction.recipient-only',
          'effect.remove-boon',
          ...at(reach),
          free,
          cd
        )
        break
      case 'late':
        passive(name, 'boon.regenerate', 'boon.reduce-bane', half)
        break
      case 'reveal':
      case 'counterspell':
        react(
          key === 'reveal' ? 'trigger.on-stamina' : 'trigger.on-recover',
          other,
          'restriction.source-only',
          'opposition.oppose',
          'range.any',
          free,
          cd
        )
        break
      case 'feast':
        landed('trigger.on-remove-boon', heal, hurt, cd)
        break
      case 'lure':
        response('trigger.on-stamina', grant, hide, clean, cd)
        break
      case 'ash':
        react(on(type), own, notMe, fail, grant, gain, self, 'unique.innate')
        break
      case 'stoke':
        action(name, grant, x('boon.cumulative-x', gain), 'range.self', free, rest)
        break
      case 'plant':
        stockUp(on(type), notMe)
        break
      case 'dew':
        spend(heal, clean)
        break
      case 'bank':
        stockUp('trigger.on-remove-boon', notMe)
        break
      case 'spend':
        spend(grant, hide, boost('Stamina'), free)
        break
      case 'cast':
        spend(grant, hide, move, free)
        break
      case 'rushStock':
        stockUp('trigger.on-move')
        break
      case 'spirit':
        react('trigger.on-attack', own, notMe, aid, free, self, use(1), cd)
        break
      case 'sap':
        landed('trigger.on-bane', heal, hurt, cd)
        break
      case 'sapling':
        response('trigger.on-recover', grant, boost('Defend'), luck('Defend'), cd)
        break
      case 'renewal':
        response('trigger.on-defend', grant, boost('Stamina'), luck('Stamina'), cd)
        break
      case 'healstep':
        woundHeal('trigger.on-move', cd)
        break
      case 'reclaim':
        response('trigger.on-remove-bane', grant, hide, rest)
        break
    }
  }
  if (!child) part(first as Part, left)
  part(second, child ? 'Tend ' + left : right)
  const backing = (skill: string) =>
    ['Attack', 'Defend'].includes(skill)
      ? luck('Defend')
      : boost(
          ['Move', 'Recover', 'Support', 'Oppose', 'Remove Boon'].includes(skill) ? skill : 'Bolster'
        )
  const shared = child ? ['unique.shared'] : []
  // Expensive signatures get a more concentrated pair of matching Boons.
  const focusAttack = ['tar', 'salt', 'attrition', 'command', 'feint'].includes(mode)
  passive(
    expert,
    ...shared,
    focus(type),
    edge(type),
    ...(focusAttack ? [] : [boost('Defend')]),
    backing(roll(first))
  )
  // The second Passive backs the follow-through as well as the guard.
  // Both the stock spender and its source can call on Bolster.
  const payoff = roll(second)
  const secondRoll = ['Move', 'Recover', 'Support', 'Oppose', 'Remove Boon', 'Defend'].includes(payoff)
    ? payoff
    : 'Bolster'
  const reserveTag = focusAttack ? boost('Defend') : child ? boost('Health') : reserve()
  const finish = payoff === 'Attack' ? quick : payoff === 'Defend' ? boost('Move') : luck(secondRoll)
  const extra = shield === 'shift' || shield === 'slip' ? luck('Move') : quick
  // Equal Boosts do not stack. Redirect a repeated benefit to the guard.
  const follow = backing(payoff)
  const same = JSON.stringify(follow) === JSON.stringify(backing(roll(first)))
  passive(
    school,
    ...shared,
    same ? luck('Defend') : follow,
    reserveTag,
    secondRoll === 'Move' ? quick : extra,
    finish
  )
  if (child) {
    const tags: Tag[] =
      first === 'screen'
        ? ['trigger.on-attack', 'opposition.defend', move, 'restriction.recipient-only', ...at(1)]
        : first === 'escort'
          ? ['trigger.on-damage', move, heal, success, 'restriction.recipient-only', ...at(1)]
          : first === 'signal'
            ? [on(type), aid, 'restriction.recipient-only', ...at(3)]
            : first === 'comfort'
              ? [
                  on(type),
                  heal,
                  clean,
                  success,
                  'restriction.source-only',
                  'restriction.if-target-wounded',
                  ...at(2),
                ]
              : [
                  on(type),
                  grant,
                  boost('Stamina'),
                  luck('Defend'),
                  success,
                  'restriction.source-only',
                  ...at(2),
                ]
    const purchase = (title: string, list: Tag[]) =>
      compile(
        title,
        100,
        list.map((t) => (typeof t === 'string' ? { id: t } : t)),
        { independent: true }
      )
    childrenOut.push({
      ownerSkill: left,
      skills: [purchase(right, ['function.reaction', ...tags, other, notMe, free, cd])],
      flaws: [
        purchase('Frail Link', [
          'flaw.function',
          x('bane.amplify-x', r.pick(['Fire', 'Cold', 'Bludgeoning'])),
        ]),
      ],
    })
  }
  return true
}
