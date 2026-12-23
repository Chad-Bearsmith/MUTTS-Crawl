// Review 55. Each line is an author's brief, not a list of purchases.
// The first affinity is the preferred plan. Others describe what it can become.
// The noun is used only for names. The drawing, location and opponent have no vote.
import type { enemyPlans } from '../enemy.ts'
export type Plan = (typeof enemyPlans)[number]
export type Shelter = 'guard' | 'shell' | 'mist' | 'escape' | 'renew' | 'mend'
export type Thread =
  | 'bind'
  | 'duel'
  | 'shell'
  | 'stride'
  | 'pounce'
  | 'veil'
  | 'bleed'
  | 'mend'
  | 'drain'
  | 'flare'
  | 'tempo'
  | 'hex'
  | 'strip'
  | 'aim'
  | 'shed'
  | 'vow'
type Brief = readonly [string, Shelter, Thread, Thread, Thread, Thread]
export const lineages = {
  'Chain Hound': ['Collar', 'guard', 'bind', 'pounce', 'duel', 'stride'],
  'Ash Jackal': ['Ash', 'mist', 'pounce', 'veil', 'hex', 'stride'],
  'Briar Lobster': ['Burr', 'shell', 'bleed', 'shell', 'shed', 'duel'],
  'Porcelain Duelist': ['Glaze', 'guard', 'duel', 'aim', 'shell', 'tempo'],
  'Rush Boar': ['Tusk', 'escape', 'stride', 'bind', 'pounce', 'shell'],
  'Gutter Kite': ['Gale', 'escape', 'stride', 'tempo', 'aim', 'hex'],
  'Dune Skipper': ['Dune', 'escape', 'stride', 'pounce', 'flare', 'shed'],
  'Wick Wraith': ['Wick', 'mist', 'flare', 'veil', 'bleed', 'drain'],
  'Lantern Pike': ['Lantern', 'mist', 'veil', 'aim', 'stride', 'pounce'],
  'Mourning Veil': ['Shroud', 'mist', 'hex', 'veil', 'vow', 'drain'],
  'Salt Bat': ['Salt', 'escape', 'drain', 'bleed', 'pounce', 'stride'],
  'Cairn Tortoise': ['Cairn', 'shell', 'shell', 'mend', 'vow', 'bind'],
  'Moss Elk': ['Antler', 'shell', 'mend', 'bind', 'stride', 'shed'],
  'Scalding Urn': ['Glaze', 'shell', 'flare', 'shed', 'bleed', 'shell'],
  'Tallow Idol': ['Tallow', 'renew', 'mend', 'flare', 'vow', 'shed'],
  'Shell Fencer': ['Shell', 'guard', 'duel', 'mend', 'shell', 'hex'],
  'Marsh Reaper': ['Sickle', 'mist', 'drain', 'bleed', 'stride', 'aim'],
  'Pin Cushion': ['Needle', 'escape', 'bind', 'mend', 'stride', 'duel'],
  'Smelter Imp': ['Coal', 'escape', 'flare', 'tempo', 'pounce', 'bleed'],
  'Dice Magpie': ['Coin', 'escape', 'tempo', 'hex', 'stride', 'veil'],
  'Gate Ox': ['Horn', 'guard', 'shell', 'bind', 'duel', 'vow'],
  'Brass Cicada': ['Chorus', 'mist', 'tempo', 'hex', 'shed', 'aim'],
  'Gilt Widow': ['Silk', 'escape', 'bleed', 'bind', 'veil', 'pounce'],
  'Wax Soldier': ['Wax', 'shell', 'shed', 'vow', 'shell', 'bind'],
  'White Heron': ['Feather', 'escape', 'strip', 'aim', 'stride', 'veil'],
  'Rust Beetle': ['Rust', 'shell', 'strip', 'shell', 'bleed', 'shed'],
  'Pearl Mimic': ['Pearl', 'mist', 'strip', 'drain', 'veil', 'mend'],
  'Herb Snatcher': ['Briar', 'escape', 'mend', 'strip', 'hex', 'stride'],
  'Flint Ram': ['Flint', 'shell', 'flare', 'pounce', 'tempo', 'shell'],
  'Old Husk': ['Husk', 'renew', 'shed', 'veil', 'mend', 'hex'],
  'Thorn Needle': ['Thorn', 'shell', 'bleed', 'duel', 'aim', 'shell'],
  'Carrion Bell': ['Knell', 'shell', 'hex', 'duel', 'tempo', 'drain'],
  'Sand Dollar': ['Sand', 'guard', 'veil', 'shell', 'duel', 'shed'],
  'Sable Lamprey': ['Jaw', 'renew', 'drain', 'hex', 'bind', 'mend'],
  'Bone Collector': ['Bone', 'shell', 'bleed', 'mend', 'aim', 'drain'],
  'Iron Anemone': ['Anchor', 'shell', 'bind', 'shell', 'vow', 'duel'],
  'Rune Stoat': ['Rune', 'escape', 'stride', 'hex', 'shed', 'veil'],
  'Moon Runner': ['Lunar', 'mist', 'stride', 'bind', 'tempo', 'pounce'],
  'Clay Warden': ['Clay', 'guard', 'vow', 'shell', 'bind', 'duel'],
  'Razor Koi': ['Fin', 'escape', 'stride', 'bleed', 'pounce', 'shed'],
  'Coal Viper': ['Ember', 'mist', 'flare', 'bleed', 'pounce', 'duel'],
  'Hail Drummer': ['Hail', 'shell', 'tempo', 'bind', 'aim', 'vow'],
  'Red Banner': ['Banner', 'shell', 'vow', 'tempo', 'duel', 'stride'],
  'Ink Flood': ['Ink', 'mist', 'veil', 'hex', 'drain', 'bind'],
  'Glass Thorn': ['Glass', 'guard', 'duel', 'flare', 'shell', 'aim'],
  'Tin Mantis': ['Shear', 'guard', 'duel', 'stride', 'pounce', 'shell'],
  'Rain Snail': ['Rain', 'shell', 'mend', 'bleed', 'shed', 'shell'],
  'Vault Rat': ['Vault', 'escape', 'strip', 'stride', 'veil', 'pounce'],
  'Echo Mask': ['Echo', 'mist', 'tempo', 'bleed', 'hex', 'aim'],
  'Cinder Crown': ['Royal', 'mist', 'vow', 'veil', 'flare', 'hex'],
  'Bog Lantern': ['Bog', 'renew', 'drain', 'strip', 'veil', 'hex'],
  'Copper Swarm': ['Copper', 'shell', 'shell', 'hex', 'stride', 'vow'],
  'Cave Spinner': ['Web', 'renew', 'bind', 'bleed', 'shed', 'pounce'],
  'Blue Comet': ['Comet', 'escape', 'aim', 'stride', 'flare', 'tempo'],
  Breakwater: ['Tide', 'guard', 'shell', 'duel', 'vow', 'shed'],
  Spindle: ['Spool', 'renew', 'bleed', 'bind', 'mend', 'shed'],
  Tollkeeper: ['Toll', 'guard', 'duel', 'bind', 'strip', 'vow'],
  Leech: ['Pulse', 'mist', 'drain', 'mend', 'hex', 'pounce'],
  Harrier: ['Flash', 'escape', 'stride', 'hex', 'tempo', 'veil'],
  Ambusher: ['Fang', 'escape', 'pounce', 'veil', 'duel', 'stride'],
  Kiln: ['Furnace', 'shell', 'flare', 'aim', 'shell', 'shed'],
  Marksman: ['Sight', 'escape', 'aim', 'veil', 'strip', 'stride'],
  Molting: ['Scale', 'guard', 'shed', 'shell', 'mend', 'duel'],
  Gambit: ['Wager', 'mend', 'tempo', 'duel', 'hex', 'pounce'],
} as const satisfies Record<Plan, Brief>
