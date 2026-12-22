import { independentGear } from '../rules/equipment.ts'
// Build Review 10. A prize buys one permanent purchase. A new companion's
// creation budget is separate from later grants made to its own inventory.
import { newPartner, partnerOptions } from '../rules/partnerRoles.ts'
import { adaptiveFlaws } from '../rules/partnerFlaws.ts'
import { partnerFlaws } from '../rules/partners.ts'
import { favorInnate } from '../rules/innate.ts'
import { nameKey } from '../naming.ts'
import { compile, stream, type Purchase } from '../rules/construction.ts'
import { type Binding } from '../rules/library.ts'
import type { Party } from '../rules/party.ts'
import type { Bonus } from './goods.ts'

type Tag = string | Binding
const x = (id: string, x: string) => ({ id, x })
const free = { id: 'unique.n-free', n: 1 },
  cd = 'restriction.cooldown-1'
const far = ['range.same-zone', 'range.distance-1', 'range.distance-2']
const guard = ['trigger.on-attack', 'opposition.defend', 'restriction.reactive']
const notMe = 'restriction.if-not-targeted',
  self = 'range.self-only'
const reactive = ['restriction.reactive', notMe]
const boost = (roll: string) => x('boon.boost-x-universal-or-category', roll)
const fortune = (roll: string) => x('boon.fortune-x-universal-or-category', roll)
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
const images: Record<string, string[]> = {
  Fire: ['Cinder', 'Ember'],
  Cold: ['Winter', 'Frost'],
  Electric: ['Storm', 'Spark'],
  Acid: ['Briar', 'Vitriol'],
  Slashing: ['Saber', 'Thorn'],
  Bludgeoning: ['Hammer', 'Boulder'],
  Piercing: ['Quill', 'Needle'],
  Void: ['Dusk', 'Hollow'],
  Psychic: ['Dream', 'Echo'],
  Radiant: ['Dawn', 'Sun'],
}
const signature = (p: Purchase) =>
  p.labels
    .map((l) => (elements.includes(l) ? 'Damage' : l))
    .sort()
    .join('/')
function fresh(used: Set<string>, name: string) {
  let result = name
  for (let i = 2; used.has(nameKey(result)); i++) result = name + ' ' + i
  used.add(nameKey(result))
  return result
}
export function prize(
  s: Party,
  seed: number,
  points: number,
  newBody: boolean,
  recipient?: string,
  otherThan?: Purchase
): Bonus {
  const actor = s.field.find((u) => u.body?.name === recipient)
  if (!actor || (actor.body && independentGear(actor.body)) || (newBody && recipient !== undefined))
    throw Error('Invalid Reward recipient')
  const r = stream(seed)
  const words = stream((seed ^ 0x7411af07) >>> 0)
  const used = new Set(
    s.field.flatMap((u) =>
      [...u.catalog, ...u.held].flatMap(({ purchase: p }) => [
        nameKey(p.name),
        nameKey(p.displayName ?? p.name),
      ])
    )
  )
  for (const p of s.build.skills) used.add(nameKey(p.name))
  const owner = s.build.skills.filter((p) => !p.labels.includes('No Improvement'))
  const kit = actor.catalog
    .map((i) => i.purchase)
    .filter((p) => !p.labels.includes('No Improvement') && p.fn !== 'Flaw')
  const independent = newBody || recipient !== undefined
  const partners = s.partners && independent
  const source = owner.filter(
    (p) =>
      p.fn === 'Action' &&
      p.labels.includes('Attack') &&
      (!partners || (!p.labels.includes('Unreactable') && !p.labels.includes('Shared Only')))
  )
  const damage = [...new Set(source.flatMap((p) => p.labels.filter((l) => elements.includes(l))))]
  const element = r.pick(damage.length ? damage : elements)
  const image = words.pick(images[element])
  if ((s.partners === 'varied' || s.partners === 'adaptive') && newBody) {
    const unique = (name: string) => fresh(used, name)
    const { body, skill } = newPartner(
      owner,
      seed,
      points,
      element,
      image,
      unique,
      otherThan,
      s.build.independent.flatMap((c) => c.skills),
      s.partners === 'adaptive'
    )
    return {
      type: 'awardSkill',
      skill: body,
      independent: {
        skills: [skill],
        flaws: (s.partners === 'adaptive' ? adaptiveFlaws : partnerFlaws)(seed, skill, owner, unique),
      },
    }
  }
  const has = (label: string) => kit.some((p) => p.labels.includes(label))
  const hasPassive = (label: string) => kit.some((p) => p.fn === 'Passive' && p.labels.includes(label))
  const choices: { weight: number; skill: Purchase; role: string }[] = []
  const add = (weight: number, role: string, title: string, ...tags: Tag[]) => {
    if (weight <= 0) return
    const p = compile(
      title,
      points,
      tags.map((t) => (typeof t === 'string' ? { id: t } : t)),
      { independent, purpose: newBody ? 'Skill' : 'Reward' }
    )
    const existing = newBody
      ? owner.filter(
          (q) => q.labels.includes('Shared') || (partners && q.labels.includes('Shared Only'))
        )
      : kit
    if (existing.some((q) => signature(q) === signature(p))) return
    // A different timing roll on the same Warden is still the same
    // reward choice. Compare the final name including any inventory suffix.
    if (
      otherThan &&
      (signature(otherThan) === signature(p) || fresh(new Set(used), title) === otherThan.name)
    )
      return
    choices.push({ weight, role, skill: p })
  }
  const key = r.pick(['restriction.cooldown-2', { id: 'restriction.charges', n: 5 }])
  const action = 'function.action',
    reaction = 'function.reaction',
    passive = 'function.passive'
  const onHit = x('trigger.on-x', element)
  const onOwner = damage.length ? onHit : 'trigger.on-attack'
  const clean = 'effect.remove-bane'
  // A high-tier Skill can afford to protect the next hit too. Keep limited
  // cleanses and companion intercepts as distinct, situational alternatives.
  const repeat = favorInnate(seed, points)
  if (otherThan && !newBody) {
    // Self-contained ways to change plans. A shared AP pool or an
    // unfamiliar Damage type must not force another purchase first.
    if (!actor.body?.labels.includes('Anchored') && !otherThan.labels.includes('Move'))
      add(
        3,
        'Scout',
        'Vanishing Step',
        action,
        'effect.move',
        'effect.bolster',
        'boon.hidden',
        'range.self',
        'unique.deployment',
        { id: 'restriction.charges', n: 4 }
      )
    if (!otherThan.labels.includes('Recover'))
      add(3, 'Medic', 'Lifeline', action, 'effect.recover', clean, ...far, 'unique.lucky', {
        id: 'restriction.charges',
        n: 3,
      })
    if (!otherThan.labels.includes('Defend')) {
      const timing = repeat ? ['unique.innate'] : [free, 'restriction.cooldown-2']
      add(3, 'Keeper', 'Turn the Tide', reaction, ...guard, clean, ...timing, self)
    }
    if (!otherThan.labels.includes('Regenerate'))
      add(
        3,
        'Renew',
        'Rally at Dawn',
        action,
        'effect.bolster',
        'boon.regenerate',
        'range.self',
        'unique.deployment',
        { id: 'restriction.charges', n: 3 }
      )
    if (
      !otherThan.labels.includes('Attack') &&
      !kit.some((q) => q.fn === 'Reaction' && q.labels.includes('Attack'))
    )
      add(
        3,
        'Counter',
        'Pocket Sand',
        reaction,
        'trigger.on-attack',
        'effect.attack',
        'bane.blind',
        free,
        'restriction.reactive',
        'restriction.if-targeted',
        'restriction.source-only',
        'restriction.cooldown-2',
        ...far
      )
    if (!independent && !otherThan.labels.includes('Fortune Stamina') && !hasPassive('Fortune Stamina'))
      add(
        2,
        'Tempo',
        'First Light',
        passive,
        'boon.boost-initiative',
        boost('Stamina'),
        fortune('Stamina')
      )
    if (!otherThan.labels.includes('Reduce Bane'))
      add(2, 'Ward', 'Quiet Harbor', passive, 'boon.reduce-bane', boost('Health'))
  }
  if ((s.partners === 'varied' || s.partners === 'adaptive') && actor.body && !otherThan) {
    // A later Skill can open a different turn without buying a second body.
    // Keep the established self-care and passive offers in the same draw.
    const own = actor.body.labels.some((l) => l.startsWith('Autonomous '))
    const pool = partnerOptions(owner, seed, points, element, s.partners === 'adaptive')
    const taken = new Set(
      pool.filter((p) => kit.some((q) => q.name.replace(/ \d+$/, '') === p.title)).map((p) => p.job)
    )
    for (const p of pool) {
      if (p.body === 'post' && !actor.body.labels.includes('Stationary')) continue
      if (p.body === 'decoy' && !actor.body.labels.includes('Reset')) continue
      if (p.body === 'reborn' && !actor.body.labels.includes('Revive')) continue
      if (taken.has(p.job) || (p.body === 'direct' && !own)) continue
      if (p.body === 'close' && !actor.body.labels.includes('Anchored')) continue
      add(1, p.role, p.title, ...p.tags)
    }
  }
  if (partners && (!otherThan || newBody)) {
    // Non-Defend Reactions need a real window. A matching element on an
    // Unreactable or Shared Only Attack does not create one for the owner.
    const known = newBody
      ? owner.filter((p) => p.labels.includes('Shared') || p.labels.includes('Shared Only'))
      : kit
    const present = (label: string) =>
      known.some(
        (p) => p.fn === 'Reaction' && p.labels.includes(label) && !p.labels.includes('Self Only')
      )
    const ally = 'restriction.recipient-only',
      sourceOnly = 'restriction.source-only'
    const hit = 'restriction.if-initial-success'
    const timing = stream((seed ^ 0x61405d8c) >>> 0)
    const charges = { id: 'restriction.charges', n: timing.pick([4, 5, 6]) }
    const shots = source.filter((p) => p.labels.includes(element))
    const long = shots.some((p) => p.labels.some((t) => ['Any', '3', '4'].includes(t)))
    if ((newBody || !present('Defend')) && !otherThan?.labels.includes('Defend')) {
      add(
        present('Defend') ? 1 : has('Defend') ? 4 : 7,
        'Warden',
        'Hold the Crossing',
        reaction,
        repeat ? 'trigger.on-damage' : 'trigger.on-attack',
        'opposition.defend',
        ...reactive,
        ally,
        hit,
        ...(repeat ? ['unique.innate'] : [free, cd]),
        'range.same-zone'
      )
      add(
        present('Defend') ? 1 : has('Remove Bane') ? 2 : 5,
        'Bell',
        'Break the Curse',
        reaction,
        ...guard,
        clean,
        free,
        notMe,
        ally,
        charges,
        'range.same-zone',
        'range.distance-1'
      )
    }
    if (shots.length && !present('Support'))
      add(
        5,
        'Guide',
        'Mark the Opening',
        reaction,
        onHit,
        'effect.support',
        free,
        ...reactive,
        ally,
        ...(long ? [charges, 'range.any'] : [cd, ...far])
      )
    if (shots.length && !present('Recover') && !otherThan?.labels.includes('Recover'))
      add(
        has('Recover') ? 3 : 6,
        'Piper',
        'Mending Refrain',
        reaction,
        onHit,
        'effect.recover',
        free,
        ...reactive,
        sourceOnly,
        'restriction.if-success',
        'restriction.if-target-wounded',
        cd,
        ...far
      )
    if ((newBody || !present('On Stamina')) && !otherThan?.labels.includes('Recover'))
      add(
        has('Recover') ? 3 : 6,
        'Nurse',
        'Morning Balm',
        reaction,
        'trigger.on-stamina',
        'effect.recover',
        clean,
        free,
        'restriction.reactive',
        sourceOnly,
        ally,
        'restriction.if-target-wounded',
        { id: 'restriction.charges', n: 3 },
        ...(newBody || actor.body?.labels.includes('Anchored') ? ['range.same-zone'] : far)
      )
  } else if (independent && (!otherThan || newBody)) {
    // These are free responses to the owner's shot or an ally being hit.
    // The recipient must actually be within reach of the companion.
    const responds = (effect: string) =>
      !newBody &&
      kit.some(
        (p) => p.fn === 'Reaction' && p.labels.includes(effect) && p.labels.includes('If Not Targeted')
      )
    if (!responds('Defend'))
      add(
        5,
        'Warden',
        'Hold the Crossing',
        reaction,
        ...guard,
        notMe,
        'restriction.recipient-only',
        ...(repeat ? ['unique.innate'] : [free, cd]),
        'range.same-zone',
        'range.distance-1'
      )
    if (!responds('Support'))
      add(
        5,
        'Guide',
        'Mark the Opening',
        reaction,
        onOwner,
        'effect.support',
        free,
        ...reactive,
        'restriction.recipient-only',
        cd,
        ...far
      )
    if (!responds('Recover'))
      add(
        5,
        'Piper',
        'Mending Refrain',
        reaction,
        onOwner,
        'effect.recover',
        free,
        ...reactive,
        'restriction.source-only',
        'restriction.if-success',
        'restriction.if-target-wounded',
        cd,
        ...far
      )
    if (!responds('Remove Bane') && !responds('Defend'))
      add(
        3,
        'Bell',
        'Break the Curse',
        reaction,
        ...guard,
        clean,
        free,
        notMe,
        'restriction.recipient-only',
        cd,
        ...far
      )
  }
  if (!newBody && !otherThan) {
    if (!has('Defend')) {
      if (repeat) add(5, 'Guard', image + ' Buckler', reaction, ...guard, 'unique.innate', self)
      else add(5, 'Guard', image + ' Buckler', reaction, ...guard, free, self, cd, 'unique.lucky')
    } else if (points >= 150 && !hasPassive('Hidden')) {
      const exposed = elements.filter((t) => !hasPassive('Reduce ' + t))
      const weakness = exposed.find((t) =>
        actor.catalog.some(
          ({ purchase }) => purchase.fn === 'Flaw' && purchase.labels.includes('Amplify ' + t)
        )
      )
      const resist = weakness ?? exposed.find((t) => t === element)
      add(
        4,
        'Ward',
        image + ' Mantle',
        passive,
        'boon.hidden',
        ...(hasPassive('Boost Defend') || hasPassive('Boost') ? [] : [boost('Defend')]),
        ...(hasPassive('Fortune Defend') || hasPassive('Fortune') ? [] : [fortune('Defend')]),
        ...(resist ? [x('boon.reduce-x', resist)] : [])
      )
    }
    if (!hasPassive('Regenerate'))
      add(
        has('Recover') ? 2 : 6,
        'Renew',
        'Second Spring',
        passive,
        'boon.regenerate',
        'restriction.if-wounded',
        boost('Health')
      )
    if (!hasPassive('Reduce Bane'))
      add(
        2,
        'Ward',
        'Salt Circle',
        passive,
        'boon.reduce-bane',
        ...(has('Defend') ? [boost('Defend')] : [boost('Health')])
      )
    if (!kit.some((p) => p.labels.includes('Recover') && p.labels.includes('Remove Bane')))
      add(has('Recover') ? 2 : 5, 'Care', 'Wash the Wound', action, 'effect.recover', clean, ...far, {
        id: 'restriction.charges',
        n: 4,
      })
    if (!has('Hidden'))
      add(2, 'Cover', 'Mist Mantle', action, 'effect.bolster', 'boon.hidden', clean, 'range.self', key)
    if (!has('Move') && !actor.body?.labels.includes('Anchored'))
      add(3, 'Escape', 'Slip the Knot', action, 'effect.move', clean, 'range.self', 'unique.lucky', cd)
    if (!has('Reduce Bane') && has('Bolster'))
      add(
        2,
        'Brace',
        'Batten the Hatches',
        action,
        'effect.bolster',
        'boon.reduce-bane',
        clean,
        'range.self',
        'restriction.cooldown-2'
      )
    if (!independent) {
      const supported = ['Stamina', 'Defend', 'Recover', 'Bolster', 'Support', 'Move'].filter(
        (l) => has(l) && !hasPassive('Fortune ' + l)
      )
      if (supported.length) {
        const roll = r.pick(supported)
        const focus = hasPassive('Boost ' + roll) ? boost('Health') : boost(roll)
        const title: Record<string, string> = {
          Stamina: 'Borrowed Time',
          Defend: 'Watch the Blade',
          Recover: 'Healing Knot',
          Bolster: 'Raise the Standard',
          Support: 'Keep the Beat',
          Move: 'Find the Current',
        }
        add(
          5,
          'Focus',
          title[roll],
          passive,
          fortune(roll),
          focus,
          ...(hasPassive('Boost Initiative') ? [] : ['boon.boost-initiative'])
        )
      }
      if (!has('Support') && !hasPassive('Fortune Stamina'))
        add(
          3,
          'Reserve',
          'Catch Your Breath',
          reaction,
          'trigger.on-stamina',
          'effect.support',
          free,
          'restriction.self-active',
          self,
          'restriction.if-initial-failure'
        )
      if (damage.length && !source.some((p) => p.labels.includes('Any') || p.labels.includes('4'))) {
        // Preserve the existing Attack at every distance where it can be used.
        const beyond = [1, 2, 3, 4]
          .filter((d) => !source.some((p) => p.labels.includes(String(d))))
          .map((d) => 'range.distance-' + d)
        const bane = has('Immobile')
          ? x('bane.hinder-x-universal-or-category', 'Defend')
          : 'bane.immobile'
        add(
          6,
          'Reach',
          image + (typeof bane === 'string' ? ' Tether' : ' Breach'),
          action,
          'effect.attack',
          'damage.' + element.toLowerCase(),
          bane,
          ...beyond,
          beyond.length > 2 ? 'restriction.cooldown-2' : cd
        )
      }
    }
    // Once the obvious gaps are covered, offer late specializations. Give
    // priority to real weaknesses from this actor's own Flaws.
    if (!choices.length) {
      const weak = actor.catalog
        .filter((i) => i.purchase.fn === 'Flaw')
        .flatMap((i) => i.purchase.labels)
      const types = elements.filter((t) => !hasPassive('Reduce ' + t))
      for (const type of types) {
        const roll = r.pick([
          'Health',
          ...['Defend', 'Recover', 'Bolster', 'Move', 'Support'].filter(has),
        ])
        add(
          weak.includes('Amplify ' + type) ? 6 : 1,
          'Ward',
          images[type][0] + ' Ward',
          passive,
          x('boon.reduce-x', type),
          boost(roll),
          fortune(roll)
        )
      }
    }
  }
  // Fully covered kits can still gain a finite reserve for a long fight.
  // Distinct charges and reach support either a rescue or an escape.
  if (!choices.length) {
    for (let n = 3; n <= 8; n++) {
      for (const range of [far, ['range.any'], ['range.same-zone']]) {
        add(1, 'Rescue', 'Last Ferry', action, 'effect.recover', clean, 'unique.lucky', ...range, {
          id: 'restriction.charges',
          n,
        })
      }
    }
  }
  // An unusual set of Shared purchases can exhaust the normal choices.
  // Rescue a hurt ally after Damage without competing for the next AP.
  if (partners && newBody && !choices.length)
    add(
      1,
      'Lifeguard',
      'After the Storm',
      reaction,
      'trigger.on-damage',
      'effect.recover',
      free,
      ...reactive,
      'restriction.recipient-only',
      'restriction.if-success',
      'restriction.if-target-wounded',
      { id: 'restriction.charges', n: 4 },
      ...far
    )
  // Even after exhausting the finite distinct recipes the rolled Skill
  // remains available as a separate reserve with a separate charge counter.
  if (!choices.length)
    choices.push({
      role: 'Rescue',
      weight: 1,
      skill: compile(
        'Last Ferry',
        points,
        [
          { id: action },
          { id: 'effect.recover' },
          { id: clean },
          { id: 'range.any' },
          { id: 'restriction.charges', n: 4 },
        ],
        { independent, purpose: 'Reward' }
      ),
    })
  let ticket = r.draw(choices.reduce((n, c) => n + c.weight, 0))
  const pick = choices.find((c) => (ticket -= c.weight) < 0)!
  const skill = pick.skill
  skill.name = fresh(used, skill.name)
  if (!newBody) return { type: 'awardSkill', skill, ...(recipient !== undefined ? { recipient } : {}) }
  const body = compile(
    fresh(used, image + ' ' + pick.role),
    points,
    [
      { id: 'function.independent' },
      ...(pick.role === 'Warden' || pick.role === 'Nurse' ? [{ id: 'independent.anchored' }] : []),
    ],
    { purpose: 'Reward' }
  )
  if (partners)
    return {
      type: 'awardSkill',
      skill: body,
      independent: { skills: [skill], flaws: partnerFlaws(seed, skill, owner, (n) => fresh(used, n)) },
    }
  const weak = elements.filter((l) => !damage.includes(l))
  const weaknesses = weak.length ? weak : elements.slice()
  const count = r.draw(3) === 0 && weaknesses.length > 1 ? 2 : 1
  const first = 5 * Math.floor(points / 10)
  const flaws = Array.from({ length: count }, (_, index) => {
    const [type] = weaknesses.splice(r.draw(weaknesses.length), 1)
    return compile(
      'Frail to ' + type,
      count === 1 ? points : index === 0 ? first : points - first,
      [{ id: 'flaw.function' }, x('bane.amplify-x', type)],
      { independent: true }
    )
  })
  return { type: 'awardSkill', skill: body, independent: { skills: [skill], flaws } }
}
