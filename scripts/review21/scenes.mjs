// Offline presentation fixtures. Staged positions, wounds, AP, names and
// demonstration purchases. All subsequent choices come from the rules engine.
import { compile } from '../../src/rules/construction.ts'
import { combat } from '../../src/rules/combat.ts'
import { encounter } from '../../src/rules/encounter.ts'
import { decision } from '../../src/encounters/decisions.ts'
import { appearance, forms, hero } from '../../src/encounters/cast.ts'
import { freshEntry } from '../../src/encounters/journal.ts'
import { budget } from '../../src/rules/creation.ts'
const skill = (name, points, ...tags) =>
  compile(
    name,
    points,
    tags.map((id) => (typeof id === 'string' ? { id } : id))
  )
const fire = ['function.action', 'effect.attack', 'damage.fire']
const single = skill('Fire Bolt', 145, ...fire, 'bane.blind', 'range.any')
const twin = skill('Forked Flame', 160, ...fire, { id: 'unique.n-targets', n: 2 }, 'range.any')
const sweep = skill('Firebreak', 155, ...fire, { id: 'unique.multitarget-n', n: 1 }, 'range.any')
const burst = skill('Flashover', 150, ...fire, { id: 'unique.explosive-n', n: 1 }, 'range.any')
const near = skill('Ember Strike', 122, ...fire, 'range.same-zone', 'range.distance-1')
const guard = skill(
  'Cinder Veil',
  100,
  'function.reaction',
  'trigger.on-attack',
  'opposition.defend',
  'restriction.reactive',
  'restriction.if-initial-success',
  'range.self-only'
)
const a = 'Basic Foe',
  e = 'Basic Elite',
  h = 'Heroic Foe'
export const scenes = [
  {
    title: 'Riverside Plaza',
    theme: 'Riverside-Plaza',
    seed: 7,
    zone: 2,
    skills: [single, twin, near],
    enemies: [
      [0, a, 3, 33],
      [4, a, 3, 10],
      [5, a, 4, 6],
      [6, a, 5, 28],
    ],
  },
  {
    title: 'Windmill Hills',
    theme: 'Windmill-Hills',
    seed: 11,
    zone: 1,
    skills: [near, single, twin],
    enemies: [
      [7, e, 2, 27],
      [8, a, 4, 0],
    ],
  },
  {
    title: 'Flooded Belfry',
    theme: 'Flooded-Belfry',
    seed: 9,
    zone: 2,
    skills: [sweep, burst, single],
    enemies: [
      [4, a, 3, 64],
      [1, a, 3, 44],
      [0, a, 3, 98],
      [7, a, 3, 32],
    ],
  },
  {
    title: 'Sunken Kiln',
    theme: 'Sunken-Kiln',
    seed: 17,
    zone: 2,
    skills: [twin, single, near],
    enemies: [
      [6, e, 3, 11],
      [8, e, 5, 28],
    ],
  },
  {
    title: 'Ferry Crossing',
    theme: 'Ferry-Crossing',
    seed: 37,
    zone: 3,
    skills: [burst, sweep, single],
    enemies: [
      [0, a, 3, 21],
      [6, a, 3, 18],
      [1, a, 5, 6],
    ],
  },
  {
    title: 'Autumn Weir',
    theme: 'Autumn-Weir',
    seed: 32,
    zone: 2,
    skills: [single, near, twin],
    enemies: [
      [13, h, 3, 38],
      [12, a, 4, 68],
    ],
  },
  {
    title: 'Ember Foundry',
    theme: 'Ember-Foundry',
    seed: 12,
    zone: 2,
    skills: [twin, single, near],
    enemies: [
      [14, e, 3, 217],
      [5, a, 4, 198],
    ],
  },
]
const attacks = {
  frog: ['Lantern Spit', 'acid'],
  courier: ['Last Delivery', 'piercing'],
  gryphon: ['Wing Cut', 'slashing'],
  fox: ['Reed Fang', 'piercing'],
  scarab: ['Shell Strike', 'bludgeoning'],
  pip: ['Chime', 'psychic'],
  stump: ['Root Lash', 'bludgeoning'],
}
function kit(health, stamina, skills) {
  return {
    seed: 0,
    skills,
    independent: [],
    universal: [
      skill('Health', health, 'function.universal'),
      skill('Stamina', stamina, 'function.universal'),
    ],
  }
}
export function setup(scene) {
  const { seed, zone, skills } = scene
  const player = kit(60, 90, [...skills, guard])
  const cast = { player: appearance(hero, 0, 'Rowan') },
    tiers = {}
  const enemies = scene.enemies.map(([form, tier], i) => {
    const id = 'enemy' + i,
      f = forms[form],
      [name, kind] = attacks[f.family]
    const hp = 40 + 5 * i + (budget(tier).limit - 100) * 0.4
    cast[id] = appearance(f, 0, f.name)
    tiers[id] = tier
    return {
      id,
      build: kit(hp, budget(tier).limit - hp, [
        skill(
          name,
          budget(tier).limit,
          'function.action',
          'effect.attack',
          'damage.' + kind,
          ...(i === 0 ? ['bane.blind'] : []),
          'restriction.cooldown-1',
          'range.any'
        ),
      ]),
    }
  })
  const c = combat({ seed, player, enemies })
  const units = c.state.field
  for (const [i, u] of units.entries()) {
    u.zone = i === 0 ? zone : scene.enemies[i - 1][2]
    u.damage = i === 0 ? 21 : scene.enemies[i - 1][3]
    u.ap = i === 0 ? 2 : 0
  }
  c.state = encounter(units, { active: 'player', round: 4, turn: 5 }, seed)
  c.stage = 'turn'
  c.slot = c.order.findIndex((x) => x.id === 'player') + 1
  const log = c.order.map((o) => freshEntry(c, o.id, 'Initiative ' + o.score))
  const run = {
    contract: { seed, kind: 'Patrol', choice: 0 },
    tiers,
    cast,
    combat: c,
    log,
    picks: [],
    next: decision(c),
  }
  return run
}
