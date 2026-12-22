// Review 40. SRD Independent Skills, Flaw Tags and Trigger Events.
// An Independent buys only its own liabilities. No owner FP or Initiative.
import { compile, stream, type Purchase } from './construction.ts'
import { quote, type Binding } from './library.ts'
import { at } from './archetypes/kit.ts'

type Profile = keyof typeof traits
const traits = {
  thorn: ['Brittle Spine', 'Fire', 'Cold', 'Bludgeoning'],
  silk: ['Torn Wing', 'Slashing', 'Fire', 'Piercing'],
  chime: ['False Note', 'Psychic', 'Radiant', 'Void'],
  balm: ['Spilled Tonic', 'Cold', 'Acid', 'Bludgeoning'],
  light: ['Thin Glass', 'Cold', 'Bludgeoning', 'Void'],
  guard: ['Split Shell', 'Bludgeoning', 'Acid', 'Electric'],
  song: ['Brittle Reed', 'Slashing', 'Fire', 'Psychic'],
  drum: ['Loose Stitch', 'Piercing', 'Slashing', 'Fire'],
  rope: ['Frayed Cord', 'Slashing', 'Fire', 'Acid'],
  bell: ['Cracked Bell', 'Bludgeoning', 'Cold', 'Electric'],
} as const
const elements = [
  'Fire',
  'Cold',
  'Electric',
  'Acid',
  'Slashing',
  'Bludgeoning',
  'Piercing',
  'Void',
  'Psychic',
  'Radiant',
]
function profile(p: Purchase): Profile {
  const has = (label: string) => p.labels.includes(label)
  if (has('Attack')) return has('Move') ? 'rope' : has('Blind') || has('Immobile') ? 'silk' : 'thorn'
  if (has('Move') && !has('Recover') && !has('Defend')) return 'rope'
  if (has('On Stamina')) return has('Recover') ? 'balm' : 'chime'
  if (has('Support')) return 'light'
  if (has('Move') && has('Recover')) return 'rope'
  if (has('Recover')) return 'song'
  if (has('Defend')) return has('Remove Bane') && !has('Move') ? 'bell' : 'guard'
  return 'drum'
}

export function weaknessTheme(p: Purchase) {
  return traits[profile(p)]
}

type Kind = 'type' | 'bane' | 'mend'
type Part = { kind: Kind; cost: number; mods: Binding[]; weight: number }
const candidates: Part[] = []
// Enumerate actual costs once. A named weakness grows with work. A hit
// can instead expose the other weakness. Neither reduces the working roll.
for (const kind of ['type', 'bane', 'mend'] as const) {
  const price = quote(
    kind === 'type'
      ? { id: 'bane.amplify-x', x: 'Cold' }
      : { id: kind === 'bane' ? 'bane.amplify-bane' : 'bane.reduce-recover' }
  )
  const add = (m: number, mods: Binding[], weight: number) => {
    const cost = price + m * 5 + mods.reduce((s, b) => s + quote(b), 0)
    if (cost >= 30) candidates.push({ kind, cost, mods, weight })
  }
  for (let m = 5; m <= (kind === 'type' ? 19 : kind === 'bane' ? 12 : 9); m++) {
    add(m, [], 3)
    if (kind !== 'mend') add(m, [{ id: 'flaw.if-wounded' }], 2)
    if (kind === 'type' && m <= 12) add(m, [{ id: 'flaw.permanent' }], 1)
  }
  if (kind === 'mend') continue
  add(5, [{ id: 'flaw.n-on-damage', n: 1 }], 5)
  for (let n = 1; n <= 5; n++) {
    add(5, [{ id: 'flaw.n-when-x', x: 'skill', n }], 2)
    add(5, [{ id: 'flaw.n-when-x-success', x: 'skill', n }], 1)
  }
}

export function partnerFlaws(
  seed: number,
  p: Purchase,
  owner: Purchase[],
  fresh: (name: string) => string = (name) => name
) {
  const r = stream((seed ^ 0x24d3ae8b) >>> 0)
  const [title, ...family] = traits[profile(p)]
  const primary = r.pick(family)
  const types = elements.filter((t) => t !== primary)
  let first = true
  const canHeal = owner.some(
    (q) =>
      q.fn === 'Action' &&
      q.labels.includes('Recover') &&
      !q.labels.some((l) =>
        [
          'Shared Only',
          'No Improvement',
          'Self Only',
          'If Target Defeated',
          'If Target Not Wounded',
        ].includes(l)
      ) &&
      (q.labels.includes('Any') || q.labels.includes('0'))
  )
  const out: Purchase[] = []
  const used = new Set<Kind>()
  let remaining = p.points
  // One or two for small purchases. Large budgets can spread risk over
  // three channels. Reserve a specific vulnerability on the largest rolls.
  let slots = remaining <= 100 ? r.pick([1, 1, 2, 2, 3]) : remaining <= 175 ? r.pick([2, 2, 3]) : 3
  const hasGrowth = (a: Part) => a.mods.some((b) => b.id.startsWith('flaw.n-'))
  let growing = false
  while (slots) {
    const options = candidates.filter((a) => {
      if (a.kind !== 'type' && (used.has(a.kind) || (a.kind === 'mend' && !canHeal))) return false
      if (hasGrowth(a) && growing) return false
      const left = remaining - a.cost
      // Typed static weaknesses cover every 5 FP from 30 through 100.
      return left >= 30 * (slots - 1) && left <= 100 * (slots - 1)
    })
    if (!options.length) throw Error('No funded Independent weakness')
    const weight = (a: Part) => a.weight * (a.kind === 'type' ? 2 : 1)
    let pick = r.draw(options.reduce((s, a) => s + weight(a), 0))
    const a = options.find((a) => (pick -= weight(a)) < 0)!
    const mods = a.mods.map((b) => (b.x === 'skill' ? { ...b, x: p.name } : b))
    const type = first || a.kind !== 'type' ? primary : types.splice(r.draw(types.length), 1)[0]
    const bane =
      a.kind === 'type'
        ? { id: 'bane.amplify-x', x: type }
        : { id: a.kind === 'bane' ? 'bane.amplify-bane' : 'bane.reduce-recover' }
    const name =
      a.kind === 'bane'
        ? 'Thin Ward'
        : a.kind === 'mend'
          ? 'Slow Mending'
          : type === primary
            ? title
            : 'Frail to ' + type
    out.push(
      compile(fresh(name), a.cost, [{ id: 'flaw.function' }, bane, ...mods], {
        independent: true,
        context: { skills: [p.name] },
      })
    )
    if (a.kind === 'type') first = false
    used.add(a.kind)
    growing ||= hasGrowth(a)
    remaining -= a.cost
    slots--
  }
  return out
}

// A Support Reaction targeting the recipient must reach the enemy. A
// Recovery or Bolster targeting the attacker must reach the owner instead.
export function alignPartner(p: Purchase, owner: Purchase[]) {
  if (!p.labels.includes('Support')) return p
  const shot = owner.find((q) => q.fn === 'Action' && q.labels.includes('Attack'))!
  const reach = shot.labels.includes('Any')
    ? 4
    : Math.max(...[0, 1, 2, 3, 4].filter((n) => shot.labels.includes(String(n))))
  if (p.labels.includes('Any') || p.labels.includes(String(reach))) return p
  // Pay for longer sight with a limited reserve on once-a-round builds.
  // Already limited reserves and every-other-round uses keep their timing.
  const tags = p.bindings
    .filter((t) => !t.id.startsWith('range.'))
    .map((t) => (t.id === 'restriction.cooldown-1' ? { id: 'restriction.charges', n: 5 } : t))
  return compile(p.name, p.points, [...tags, ...at(reach).map((id) => ({ id }))], { independent: true })
}
