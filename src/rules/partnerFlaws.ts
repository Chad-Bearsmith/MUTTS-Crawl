// Review 42. SRD Flaws, Independent Skills and Trigger Events.
// An Independent funds only its own starting purchase, including on a Reward.
// Later Training and other earned Skills don't reroll or expand these Flaws.
import { compile, stream, type Purchase } from './construction.ts'
import { quote, type Binding } from './library.ts'
import { weaknessTheme } from './partners.ts'

type Tone = 'flavor' | 'tactical' | 'pronounced'
type Exposure = {
  name: string
  bane: Binding
  weight: number
  max: number
  family: 'material' | 'hex' | 'care' | 'terrain' | 'ward'
}
type Term = { magnitude: number; cost: number; tags: Binding[]; grows: boolean; weight: number }
const prices = new Map<string, Term[]>()

// Cache only numeric prices and timing templates. Never cache an actor name,
// a chosen damage type, or the state of a random stream.
function terms(base: number, cap: number, tone: Tone) {
  const key = [base, cap, tone].join('/')
  const cached = prices.get(key)
  if (cached) return cached
  const results: Term[] = []
  const add = (m: number, weight: number, ...tags: Binding[]) => {
    const cost = base + m * 5 + tags.reduce((s, t) => s + quote(t), 0)
    if (cost >= 30 && cost <= 125)
      results.push({
        magnitude: m,
        cost,
        tags,
        grows: tags.some((t) => t.id.startsWith('flaw.n-')),
        weight,
      })
  }
  for (let m = 5; m <= cap; m++) {
    add(m, tone === 'pronounced' ? 18 : 2)
    add(m, tone === 'tactical' ? 4 : 2, { id: 'flaw.if-wounded' })
    if (m <= 12) add(m, tone === 'flavor' ? 6 : 1, { id: 'flaw.permanent' })
    for (const n of [2, 3, 4]) {
      add(m, tone === 'flavor' ? 2 : 1, { id: 'flaw.over-n-10-wounded', n })
      add(m, tone === 'tactical' ? 2 : 1, { id: 'flaw.under-n-10-wounded', n: 10 - n })
    }
  }
  // Wear starts at five. A bad roll can expose the body, never the next roll.
  const w = tone === 'tactical' ? 8 : 2
  for (const event of ['on-damage', 'on-bane', 'when-success', 'when-failure'])
    add(5, w, { id: 'flaw.n-' + event, n: 1 })
  for (const n of [1, 2, 3, 4, 5]) {
    for (const event of ['when-x', 'when-x-success', 'when-x-failure'])
      add(5, w, { id: 'flaw.n-' + event, x: 'signature', n })
    add(5, w, { id: 'flaw.n-on-x', x: 'element', n })
  }
  prices.set(key, results)
  return results
}

export function adaptiveFlaws(
  seed: number,
  p: Purchase,
  owner: Purchase[],
  fresh: (name: string) => string = (name) => name
) {
  const r = stream((seed ^ 0x4938acbf) >>> 0)
  const [title, ...family] = weaknessTheme(p)
  const primary = r.pick(family)
  const materials = [primary, ...family.filter((t) => t !== primary)]
  const tone: Tone = r.pick(['flavor', 'tactical', 'tactical', 'pronounced'] as const)
  const all: Exposure[] = []
  const add = (family: Exposure['family'], name: string, bane: Binding, weight: number, max: number) =>
    all.push({ family, name, bane, weight, max })
  // The signature determines the material. Every profile has three distinct
  // elements, enough to fund 300 FP even without any owner-dependent offers.
  for (const t of materials)
    add(
      'material',
      t === primary ? title : 'Frail to ' + t,
      { id: 'bane.amplify-x', x: t },
      t === primary ? 9 : 3,
      19
    )
  const broad = tone === 'pronounced' ? 10 : tone === 'tactical' ? 5 : 2
  add('hex', 'Threadbare Ward', { id: 'bane.amplify-bane' }, broad, 12)
  add(
    'hex',
    'Lingering ' + primary,
    { id: 'bane.amplify-x', x: { id: 'bane.recurring-x', x: primary } },
    4,
    15
  )
  add('hex', 'Light Dazzled', { id: 'bane.amplify-x', x: { id: 'bane.blind' } }, 3, 10)
  add('terrain', 'Leaking Seal', { id: 'flaw-bane.amplify-environmental-bane' }, 2, 9)
  add('terrain', 'Poor Grounding', { id: 'flaw-bane.reduce-environmental-boon' }, 2, 9)
  const aid = owner.filter(
    (q) =>
      q.fn === 'Action' &&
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
  const can = (label: string) => aid.some((q) => q.labels.includes(label))
  if (can('Recover')) add('care', 'Slow Mending', { id: 'bane.reduce-recover' }, broad, 9)
  if (can('Remove Bane') || can('Remove'))
    add('care', 'Clinging Hex', { id: 'bane.reduce-remove-bane' }, 4, 9)
  const granted = can('Bolster')
  const shared = owner.some(
    (q) =>
      q.fn === 'Passive' &&
      (q.labels.includes('Shared') || q.labels.includes('Shared Only')) &&
      q.bindings.some((t) => t.id.startsWith('boon.'))
  )
  if (granted) add('ward', 'Faltering Chord', { id: 'bane.reduce-boon' }, broad, 9)
  if (granted || shared) add('ward', 'Loose Thread', { id: 'bane.amplify-remove-boon' }, 4, 10)
  const out: Purchase[] = []
  let left = p.points
  const light = tone === 'flavor'
  let slots =
    left === 100
      ? light
        ? r.pick([2, 3])
        : r.pick([1, 1, 2, 2, 3])
      : left <= 175
        ? light
          ? 3
          : r.pick([2, 2, 3])
        : light
          ? 4
          : left <= 225
            ? r.pick([3, 3, 4])
            : r.pick([3, 4, 4])
  let growing = false
  const choose = <T extends { weight: number }>(xs: T[]) => {
    let roll = r.draw(xs.reduce((s, a) => s + a.weight, 0))
    return xs.find((a) => (roll -= a.weight) < 0)!
  }
  while (slots) {
    // A static typed Flaw can always complete the draw. It spans every
    // multiple of five from 30 to 100. For four slots spend one on a
    // different family first. Select family before pricing to avoid bias
    // toward families with more possible Magnitudes.
    const first = out.length === 0
    const choices = all.flatMap((a) => {
      if (first && slots === 4 && a.family === 'material') return []
      if (first && slots === 3 && a.family !== 'material') return []
      const variants = terms(quote(a.bane), a.max, tone).filter(
        (t) =>
          (!growing || !t.grows) &&
          left - t.cost >= 30 * (slots - 1) &&
          left - t.cost <= 100 * (slots - 1)
      )
      // Favor a smaller, specific weakness on lighter rolls. Any remainder
      // still has to be bought at its real price, including at 300 BP.
      if (light) {
        const small = variants.filter((t) => t.magnitude <= 9)
        if (small.length) return [{ ...a, variants: small }]
      }
      return variants.length ? [{ ...a, variants }] : []
    })
    if (!choices.length) throw Error('No funded Independent Flaws')
    const a = choose(choices),
      t = choose(a.variants)
    const mods = t.tags.map((b) =>
      b.x === 'signature'
        ? { ...b, x: p.name }
        : b.x === 'element'
          ? { ...b, x: a.family === 'material' ? a.bane.x : primary }
          : b
    )
    out.push(
      compile(fresh(a.name), t.cost, [{ id: 'flaw.function' }, a.bane, ...mods], {
        independent: true,
        context: { skills: [p.name] },
      })
    )
    for (let i = all.length - 1; i >= 0; i--)
      if (all[i].name === a.name || (a.family !== 'material' && all[i].family === a.family))
        all.splice(i, 1)
    growing ||= t.grows
    left -= t.cost
    slots--
  }
  return out
}
