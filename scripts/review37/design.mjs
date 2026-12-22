// Designer study. MUTTS SRD Flaw Rules, R18/22/26/28. Bind actual Skill names.
// Isolate construction from player, dice, deployment, loot and progression.
import assert from 'node:assert/strict'
import { compile, stream } from '../../src/rules/construction.ts'
import { generateEnemy, enemyPlan } from '../../src/rules/enemy.ts'
import { funding } from '../../src/rules/packages.ts'
import { members } from '../../src/rules/combat.ts'
import { rollEffects } from '../../src/rules/conditions.ts'
import { lookup } from '../../src/rules/library.ts'
export const roles = ['Chain Hound', 'Spindle', 'Kiln', 'Molting', 'Leech']
export const slow = 'flaw-bane.hinder-initiative'
export const hinder = (x) => ({ id: 'flaw-bane.hinder-x', x })
export const amplify = (x) => ({ id: 'bane.amplify-x', x })
export const over = (n) => ({ id: 'flaw.over-n-10-wounded', n })
export const receive = (x, n) => ({ id: 'flaw.n-on-x', x, n })
const when = (p, n, success = false) => ({
  id: 'flaw.n-when-x' + (success ? '-success' : ''),
  n,
  x: p.name,
})
const fixed = 'flaw.permanent',
  reduce = 'bane.reduce-recover',
  fragile = 'bane.amplify-bane'
const kinds = [
  'Fire',
  'Cold',
  'Electric',
  'Acid',
  'Void',
  'Radiant',
  'Bludgeoning',
  'Piercing',
  'Slashing',
  'Psychic',
]
export function buy(skills, name, points, tags) {
  const p = compile(
    name,
    points,
    ['flaw.function', ...tags].map((t) => (typeof t === 'string' ? { id: t } : t)),
    { purpose: 'Flaw', context: { skills: skills.map((s) => s.name) } }
  )
  assert.equal(p.remainder, 0)
  return p
}
function assemble(b, fs) {
  const skills = [...b.skills.filter((p) => p.fn !== 'Flaw'), ...fs]
  assert.equal(new Set(skills.map((p) => p.name)).size, skills.length)
  assert.equal(
    fs.reduce((n, f) => n + f.points, 0),
    100
  )
  const build = { ...b, skills }
  const { left } = funding('Basic Foe', build)
  assert.equal(left.earned, 0)
  assert.equal(left.general, 0)
  return build
}
export function controls(b) {
  const r = stream((b.seed ^ 0x9dc7da44) >>> 0)
  return {
    release: b,
    static: assemble(b, [buy(b.skills, 'Exposed Core', 100, [fixed, amplify(r.pick(kinds))])]),
    tempo: assemble(b, [buy(b.skills, 'Slow to Stir', 100, [slow])]),
  }
}
export function design(seed, version = 5, rename) {
  const role = enemyPlan(seed)
  assert(roles.includes(role))
  const b = generateEnemy(seed, 'Basic Foe', rename)
  const skills = b.skills.filter((p) => p.fn !== 'Flaw')
  const has = (p, l) => p.labels.includes(l)
  const guard = skills.find((p) => has(p, 'Defend'))
  const heal = skills.find((p) => has(p, 'Recover'))
  const attack = skills.find((p) => has(p, 'Attack') && p.fn === 'Action')
  const counter = skills.find((p) => has(p, 'Attack') && p !== attack)
  const core = skills.find((p) => has(p, 'Reduce Bane'))
  const gate = (p, kind) => p.bindings.find((t) => t.id === 'restriction.' + kind + '-n-10-wounded')?.n
  const early = gate(guard, 'under')
  const r = stream((seed ^ 0x87d1320f) >>> 0)
  const options = []
  const [owner] = members('enemy0', b, false)
  const startTotal = (p) =>
    p.total +
    rollEffects(
      owner.conditions.filter((t) => t.kind === 'Boon'),
      [p.name, ...p.labels],
      false
    ).delta
  // Fill a remaining budget only with a legal tempo penalty.
  const add = (name, points, ...tags) => {
    if (points !== 100 && (points > 70 || points < 1)) return
    const target = tags.find((t) => t.id === 'flaw-bane.hinder-x')?.x
    if (target) {
      const s = skills.find((p) => p.name === target)
      assert(s && s !== attack)
      if (has(s, 'Unerring')) return
      const start = tags.find((t) => t.id === over(1).id)?.n
      if (start && gate(s, 'under') <= start) return
    }
    // Reject an excessive accumulated penalty. Only count six activations
    // if the actual source has six Charges. No extra cap exists in combat.
    const trigger = tags.find((t) => t.id?.startsWith('flaw.n-when-x'))
    if (version >= 4 && trigger) {
      const source = skills.find((s) => s.name === trigger.x)
      const horizon = Math.min(10, source.bindings.find((t) => t.id === 'restriction.charges')?.n ?? 10)
      const receiver = target && skills.find((p) => p.name === target)
      const limit = receiver ? Math.min(35, startTotal(receiver) - 25) : 25
      if (horizon * trigger.n > limit) {
        // A smaller N must carry 5 starting Magnitude. If Wounded keeps
        // it off at full health. Price the redesign through the compiler.
        const n = Math.min(3, Math.floor((limit - 5) / horizon))
        if (n < 1) return
        const success = trigger.id.endsWith('success')
        if (!target) {
          const rate = 2
          tags = ['flaw.if-wounded', when(source, rate, success), ...(!success ? [fixed] : []), reduce]
          points = success ? 65 : 100
        } else {
          const keep = tags.includes(fixed)
          tags = ['flaw.if-wounded', when(source, n, success), ...(keep ? [fixed] : []), hinder(target)]
          points = 20 + n * (success ? 5 : 10) + (keep ? 25 : 0)
          if (points > 70) return
        }
      }
    }
    const f = buy(skills, name, points, tags)
    const growth = f.bindings.some((t) => lookup(t.id).label.startsWith('N '))
    assert(!growth || f.magnitude <= 5)
    if (version > 1) {
      if (growth && f.magnitude !== 0 && !f.labels.includes('If Wounded')) return
      if (target) {
        const s = skills.find((p) => p.name === target)
        const strain =
          f.magnitude + (growth ? 3 * f.bindings.find((t) => lookup(t.id).label.startsWith('N ')).n : 0)
        if (startTotal(s) - strain < 30) return
      }
    }
    const fs = [f]
    if (points < 100)
      fs.unshift(
        buy(
          skills,
          ['Heavy Links', 'Iron Spool', 'Cold Start', 'Old Carapace', 'Cold Blood'][roles.indexOf(role)],
          100 - points,
          [slow]
        )
      )
    options.push(fs)
  }
  const split = () => r.pick([55, 60, 65, 70])
  if (version === 5) {
    // Ordinary foes. The material and habits of the bearer matter first.
    // Never inspect the player. Favor small weaknesses that can stay dormant.
    const element = attack.bindings.map((t) => lookup(t.id)).find((t) => t.category === 'Damage').label
    const kiln = element === 'Cold' ? ['Thaw Line', 'Fire'] : ['Quench Crack', 'Cold']
    const [materials, weight, dormant, weak] = {
      'Chain Hound': [
        [
          ['Copper Collar', 'Electric'],
          ['Rust Pits', 'Acid'],
          ['Brittle Links', 'Cold'],
        ],
        'Heavy Links',
        'Slipped Clasp',
        guard,
      ],
      Spindle: [
        [
          ['Dry Silk', 'Fire'],
          ['Cut Thread', 'Slashing'],
          ['Brittle Wax', 'Cold'],
        ],
        'Iron Spool',
        'Tangled Shuttle',
        guard,
      ],
      Kiln: [
        [kiln, ['Hairline Crack', 'Bludgeoning'], ['Porous Brick', 'Acid']],
        'Cold Start',
        'Leaking Pressure',
        counter,
      ],
      Molting: [
        [
          ['Thin Seam', 'Piercing'],
          ['Hollow Plate', 'Bludgeoning'],
          ['Soft Scales', 'Acid'],
        ],
        'Old Carapace',
        'Torn Seam',
        guard,
      ],
      Leech: [
        [
          ['Sun Shy', 'Radiant'],
          ['Soft Hide', 'Slashing'],
          ['Cold Blood', 'Cold'],
        ],
        'Sluggish Start',
        'Heavy Belly',
        guard,
      ],
    }[role]
    const [first, second] = materials
      .filter(([, type]) => type !== element)
      .map((t) => [r.draw(65536), t])
      .sort((a, b) => a[0] - b[0])
      .map(([, t]) => t)
    const typed = ([name, type], fp, permanent = false) =>
      buy(skills, name, fp, permanent ? [fixed, amplify(type)] : [amplify(type)])
    const late = (fp) => buy(skills, weight, fp, [slow])
    const group = (...list) => {
      assert.equal(
        list.reduce((n, f) => n + f.points, 0),
        100
      )
      options.push(list)
    }
    // Material flaws are meaningful even when this party cannot exploit them.
    const stone = r.pick([55, 60, 65, 70])
    group(late(100 - stone), typed(first, stone, true))
    group(late(30), typed(first, 35), typed(second, 35))
    if (startTotal(weak) >= 45 && !has(weak, 'Unerring')) {
      group(
        typed(first, 55, true),
        buy(skills, dormant, 45, ['flaw.if-wounded', fixed, hinder(weak.name)])
      )
    }
    if (role === 'Spindle' || role === 'Leech') {
      group(buy(skills, role === 'Spindle' ? 'Frayed Spool' : 'Slow Clot', 100, [fixed, reduce]))
      // A wound threshold switches off again when the bearer heals.
      group(
        typed(first, 55, true),
        buy(skills, role === 'Spindle' ? 'Last Yard' : 'Clotted Blood', 45, [over(5), fixed, reduce])
      )
    }
    if (role === 'Molting' || role === 'Chain Hound' || role === 'Kiln') {
      group(
        buy(
          skills,
          { Molting: 'Porous Shell', 'Chain Hound': 'Tangled Leash', Kiln: 'Open Vent' }[role],
          100,
          [fixed, fragile]
        )
      )
    }
    // Growth is allowed only from a finite source. Six successes add at most
    // six, including successful resolutions with zero degrees.
    const source = skills.find(
      (p) =>
        p !== weak &&
        p.bindings.some((t) => t.id === 'restriction.charges' && t.n <= 6) &&
        !p.labels.includes('Innate')
    )
    if (source && startTotal(weak) >= 50 && !has(weak, 'Remove Bane')) {
      group(
        late(35),
        typed(first, 40),
        buy(
          skills,
          {
            'Chain Hound': 'Twisted Collar',
            Spindle: 'Loose Weave',
            Kiln: 'Choked Flue',
            Molting: 'Bent Plate',
            Leech: 'Split Lip',
          }[role],
          25,
          ['flaw.if-wounded', when(source, 1, true), hinder(weak.name)]
        )
      )
    }
  } else if (version === 1)
    switch (role) {
      case 'Chain Hound':
        add('Twisted Collar', split(), when(counter, 5), hinder(guard.name))
        add('Caught Chain', split(), when(guard, 5), hinder(counter.name))
        break
      case 'Spindle':
        if (!early) add('Loose Weave', split(), when(heal, 5), hinder(guard.name))
        add('Spent Thread', r.pick([65, 70]), when(guard, 5, true), reduce)
        add('Snapped Thread', 100, when(guard, 6), reduce)
        break
      case 'Kiln':
        add('Warped Valve', split(), when(counter, 5, true), fixed, hinder(guard.name))
        add('Choked Flue', split(), when(guard, 5), hinder(counter.name))
        break
      case 'Molting': {
        const phase = gate(core, 'over')
        assert(phase)
        if (!early) add('Split Carapace', split(), over(phase), fixed, hinder(guard.name))
        add('Tender Shell', 100, over(phase), fragile)
        add('Torn Seam', split(), 'flaw.if-wounded', fixed, hinder(guard.name))
        break
      }
      case 'Leech':
        add('Clotted Blood', 100, over(r.pick([4, 5, 6])), reduce)
        add('Thin Blood', split(), over(r.pick([3, 4, 5])), reduce)
        if (!early) add('Heavy Belly', split(), when(heal, 5), hinder(guard.name))
    }
  else
    switch (role) {
      case 'Chain Hound': {
        // The collar can snag in either direction. Never weaken Chain Bite.
        const charges = has(counter, '6 Charges')
        const n = charges ? r.pick([5, 6]) : 5
        if (has(guard, 'Remove Bane'))
          add('Twisted Collar', 55, when(counter, 5, true), fixed, hinder(guard.name))
        else add('Twisted Collar', 5 + n * 10, when(counter, n), hinder(guard.name))
        add('Caught Chain', 55, when(guard, 5), hinder(counter.name))
        add('Dragging Links', 100, 'flaw.if-wounded', fixed, hinder(counter.name))
        if (version >= 4 && startTotal(guard) >= 50 && !has(guard, 'Remove Bane')) {
          // The lunge strains the guard. A deep wound also pulls on the counter.
          options.push([
            buy(skills, 'Heavy Links', 30, [slow]),
            buy(skills, 'Pulled Clasp', 40, ['flaw.if-wounded', when(counter, 2), hinder(guard.name)]),
            buy(skills, 'Bent Hook', 30, [over(r.pick([4, 5])), hinder(counter.name)]),
          ])
        }
        break
      }
      case 'Spindle':
        if (!early) {
          if (has(guard, 'Remove Bane'))
            add('Loose Weave', 55, when(heal, 5, true), fixed, hinder(guard.name))
          else add('Loose Weave', 55, when(heal, 5), hinder(guard.name))
        }
        if (!has(guard, 'Innate')) {
          add('Spent Thread', 65, when(guard, 5, true), reduce)
          add('Snapped Thread', 100, when(guard, 6), reduce)
        }
        // The spool can be exhausted even if a successful guard never happens.
        add('Last Yard', 100, over(r.pick([3, 4, 5])), reduce)
        break
      case 'Kiln': {
        if (version === 2) {
          if (!early) add('Warped Valve', 55, when(counter, 5, true), fixed, hinder(guard.name))
          add('Choked Flue', 55, when(guard, 5), hinder(counter.name))
          add('Lost Pressure', 100, over(r.pick([3, 4, 5])), fixed, hinder(counter.name))
        } else {
          // A late or short guard window cannot reliably follow a close burst.
          // Split FP between a defensive leak and an offensive cost instead.
          const wound = ['flaw.if-wounded', fixed, hinder(guard.name)]
          const opening = buy(skills, 'Cracked Seal', 45, wound)
          const cost = buy(skills, 'Leaking Pressure', 55, [over(r.pick([3, 4])), hinder(counter.name)])
          if (startTotal(guard) - opening.magnitude >= 30) options.push([opening, cost])
          if (!early && !gate(guard, 'over'))
            add('Warped Valve', 55, when(counter, 5, true), fixed, hinder(guard.name))
          if (!gate(guard, 'over')) add('Choked Flue', 55, when(guard, 5), hinder(counter.name))
          add('Lost Pressure', 100, over(r.pick([2, 3, 4])), fixed, hinder(counter.name))
          add('Brittle Lining', split(), ...wound)
        }
        break
      }
      case 'Molting': {
        const phase = gate(core, 'over')
        if (!early) add('Split Carapace', split(), over(phase), fixed, hinder(guard.name))
        // Test the real Core, never spending the entire budget on a canceled Bane.
        if (12 + 2 * phase > core.magnitude) add('Tender Shell', 100, over(phase), fragile)
        add('Torn Seam', split(), 'flaw.if-wounded', fixed, hinder(guard.name))
        break
      }
      case 'Leech':
        add('Clotted Blood', 100, over(r.pick([4, 5, 6])), reduce)
        add('Thin Blood', split(), over(r.pick([3, 4, 5])), reduce)
        if (!early) {
          if (has(guard, 'Remove Bane'))
            add('Heavy Belly', 55, when(heal, 5, true), fixed, hinder(guard.name))
          else add('Heavy Belly', 55, when(heal, 5), hinder(guard.name))
        }
    }
  assert(options.length > 0, role + ' ' + seed)
  const fs = r.pick(options),
    build = assemble(b, fs),
    signature = fs.at(-1)
  const linked = fs.filter((f) => !f.labels.includes('Hinder Initiative'))
  return {
    role,
    build,
    signature,
    linked,
    original: b,
    options,
    shadow: { ...build, skills: build.skills.filter((p) => !linked.includes(p)) },
  }
}
