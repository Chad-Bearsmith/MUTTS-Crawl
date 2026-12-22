// Personal Consequences never pay for Skills. Enemy packages do. Keep the
// exact budget and assign vulnerabilities without consulting the player.
import { compile, stream, type Purchase } from './construction.ts'
import { type Binding, lookup } from './library.ts'
import { budget, type EnemyPackage } from './creation.ts'

type Mark = [string, string]
const skins: Record<string, Mark[]> = {
  'Chain Hound': [
    ['Copper Collar', 'Electric'],
    ['Rust Pits', 'Acid'],
    ['Brittle Links', 'Cold'],
  ],
  Spindle: [
    ['Dry Silk', 'Fire'],
    ['Cut Thread', 'Slashing'],
    ['Brittle Wax', 'Cold'],
  ],
  Kiln: [
    ['Quench Crack', 'Cold'],
    ['Thaw Line', 'Fire'],
    ['Hairline Crack', 'Bludgeoning'],
    ['Porous Brick', 'Acid'],
  ],
  Molting: [
    ['Thin Seam', 'Piercing'],
    ['Hollow Plate', 'Bludgeoning'],
    ['Soft Scales', 'Acid'],
  ],
  Leech: [
    ['Sun Shy', 'Radiant'],
    ['Soft Hide', 'Slashing'],
    ['Cold Blood', 'Cold'],
  ],
}
const openings: Record<string, string> = {
  'Chain Hound': 'Heavy Links',
  Spindle: 'Iron Spool',
  Kiln: 'Cold Start',
  Molting: 'Old Carapace',
  Leech: 'Sluggish Start',
}
const soft: Record<string, string> = {
  Fire: 'Dry Tinder',
  Cold: 'Poor Circulation',
  Acid: 'Pitted Armor',
  Electric: 'Conductive Veins',
  Slashing: 'Soft Hide',
  Bludgeoning: 'Brittle Bones',
  Piercing: 'Open Seam',
  Psychic: 'Restless Mind',
  Radiant: 'Sun Shy',
  Void: 'Hollow Heart',
}
const paired: Record<string, string[]> = {
  Fire: ['Cold', 'Acid'],
  Cold: ['Fire', 'Bludgeoning'],
  Acid: ['Cold', 'Electric'],
  Electric: ['Acid', 'Bludgeoning'],
  Void: ['Radiant', 'Fire'],
  Radiant: ['Void', 'Psychic'],
  Slashing: ['Bludgeoning', 'Electric'],
  Bludgeoning: ['Piercing', 'Acid'],
  Piercing: ['Slashing', 'Fire'],
  Psychic: ['Void', 'Radiant'],
}
const slow = { id: 'flaw-bane.hinder-initiative' }
const exposed = { id: 'bane.amplify-bane' }
const fixed = { id: 'flaw.permanent' }
const wound = { id: 'flaw.if-wounded' }
const amp = (x: string) => ({ id: 'bane.amplify-x', x })

export function enemyFlaws(seed: number, tier: EnemyPackage, plan: string, kit: Purchase[]) {
  const b = budget(tier)
  const rank = b.flaws / b.limit - 1
  const r = stream((seed ^ 0x93b97a5d) >>> 0)
  const chance = r.draw(100)
  const style = chance < 35 ? 'flavor' : chance < 75 ? 'tactical' : 'pronounced'
  const element = kit[0].labels[kit[0].bindings.findIndex((t) => lookup(t.id).category === 'Damage')]
  const materials = skins[plan] ?? paired[element].map((type): Mark => [soft[type], type])
  const available = materials.filter(([, x]) => x !== element)
  const [first] = available.splice(r.draw(available.length), 1)
  const second = r.pick(available)
  const late = openings[plan] ?? 'Slow to Stir'
  const rest = Object.keys(soft).filter((t) => t !== first[1] && t !== second[1])
  const names = new Set(kit.map((p) => p.name))
  const flaws: Purchase[] = []
  let left = b.flaws
  function add(label: string, fp: number, ...tags: Binding[]) {
    let name = label
    for (let i = 2; names.has(name); i++) name = label + ' ' + i
    names.add(name)
    const p = compile(name, fp, [{ id: 'flaw.function' }, ...tags], {
      purpose: 'Flaw',
      context: { skills: kit.map((q) => q.name) },
    })
    if (p.remainder !== 0 || (p.bindings.some((t) => t.id.startsWith('flaw.n-')) && p.magnitude! > 5))
      throw Error('Invalid Enemy Flaw')
    flaws.push(p)
    left -= p.points
  }
  // Promotions buy separate, typed weaknesses. Split growth across distinct
  // types. A character can exploit one without compounding every hit.
  const onBane = style === 'flavor' || (style === 'tactical' && r.draw(2) === 0)
  const rate = onBane ? 40 : 50
  let growth = Math.floor((b.flaws - 30 * rank - 85) / rate)
  for (let i = rank; i > 0; i--) {
    const [x] = rest.splice(r.draw(rest.length), 1)
    const n = Math.floor(growth / i)
    add(
      x + ' Fracture',
      30 + rate * n,
      { id: onBane ? 'flaw.n-on-bane' : 'flaw.n-on-damage', n },
      amp(x)
    )
    growth -= n
  }
  const split = (mark: Mark, cost: number, permanent = false) =>
    add(mark[0], cost, ...(permanent ? [fixed] : []), amp(mark[1]))
  const guard = kit.find(
    (q) =>
      q.labels.includes('Defend') &&
      !q.labels.some((t) => t === 'Unerring' || t.startsWith('Under ')) &&
      (q.total ?? 0) >= 60
  )
  const heal =
    kit.some(
      (q) =>
        ['Action', 'Reaction'].includes(q.fn) &&
        q.labels.includes('Recover') &&
        !q.labels.includes('Unreducable')
    ) && !kit.some((q) => q.labels.includes('Regenerate'))
  const bolsters = kit.some(
    (q) =>
      ['Action', 'Reaction'].includes(q.fn) &&
      q.labels.includes('Bolster') &&
      !q.labels.includes('Unreducable')
  )
  const vulnerable = kit.some((q) => q.fn === 'Passive' && !q.labels.includes('Permanent'))
  if (style === 'flavor') {
    if (left >= 90 && r.draw(2)) {
      const small = Math.floor(left / 15) * 5
      add(late, small, slow)
      split(first, small)
      split(second, left)
    } else {
      split(first, 55 + 5 * r.draw(1 + Math.floor((left - 85) / 5)), true)
      add(late, left, slow)
    }
  } else if (style === 'tactical') {
    const choices = [
      'seam',
      'seam',
      'wound',
      ...(guard ? ['guard'] : []),
      ...(heal ? ['heal'] : []),
      ...(bolsters ? ['boon'] : []),
      ...(vulnerable ? ['dispel'] : []),
    ]
    const choice = r.pick(choices)
    const amount = left >= 100 ? 65 : 55
    if (choice === 'guard' && guard) {
      split(first, left - 40)
      add('Loose Guard', left, wound, { id: 'flaw-bane.hinder-x', x: guard.name })
    } else if (choice === 'seam') {
      split(first, Math.floor(left / 10) * 5)
      split(second, left)
    } else {
      split(first, left - amount)
      if (choice === 'heal') add('Slow Mending', left, wound, { id: 'bane.reduce-recover' })
      else if (choice === 'boon') add('Shaken Rhythm', left, wound, { id: 'bane.reduce-boon' })
      else if (choice === 'dispel') add('Loose Thread', left, { id: 'bane.amplify-remove-boon' })
      else add('Exposed Nerves', left, wound, exposed)
    }
  } else {
    // A single exploitable opening. No self-crippling Attack, AP loss or
    // passive disable. Extra pressure is either specific or wound-gated.
    const choice = r.draw(5)
    if (choice === 0) add(late, left, slow)
    else if (choice === 1) add('Exposed Core', left, { id: 'flaw.over-n-10-wounded', n: 4 }, exposed)
    else split(first, left)
  }
  if (left !== 0) throw Error('Unspent Enemy Flaw Points')
  return { style, flaws }
}
