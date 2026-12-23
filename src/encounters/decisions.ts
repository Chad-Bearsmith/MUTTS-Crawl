// SRD 33 Combat Rules, Reaction Skills, Skill Costs and Objectives.
// The interface and replay expose the same actions. Preview never consumes a roll.
import {
  deploymentZones,
  finished,
  previewUse,
  stepCombat,
  type Combat,
  type Input,
} from '../rules/combat.ts'
import { lookup } from '../rules/library.ts'
import { nameOf } from '../rules/conditions.ts'
import { stagedRemoval, removalMenu, helpfulRemovals, selection, type RemovalMenu } from './removals.ts'
import { chooseTargets, removalPool } from '../rules/resolution.ts'
import type { Purchase } from '../rules/construction.ts'
import { windowFor, targets as recipients } from '../rules/encounter.ts'
import { relativeField, type Unit } from '../rules/runtime.ts'
import { removalValue } from './terrain.ts'
import { best, deployment, moveScore, planTurn } from './tactics.ts'
import { payers } from '../rules/timing.ts'
import { tagText } from '../tagText.ts'
import { concrete } from '../rules/bindings.ts'
import { canInitiate, canTargetEnvironment } from '../rules/declaration.ts'
import { decide } from '../rules/simulation.ts'
import { configure, deploymentSetup, hasSettings, startingBoons, type Setup } from './configuration.ts'
import { roman, zones } from './generate.ts'

type Use = Extract<Input, { type: 'use' }>
export type Option = Partial<RemovalMenu> & {
  cmd: Input
  label: string
  setup?: Setup
  stagedSingle?: boolean
  splitActivation?: boolean
  skill?: Purchase
  target?: string
  preview?: ReturnType<typeof previewUse>
}
export type Decision = { title: string; options: Option[]; auto?: Input }
const automatic = (auto: Input): Decision => ({ auto, title: '', options: [] })
export const member = (c: Combat, id: string) => c.state.field.find((u) => u.id === id)!
const available = (u: Unit) => !u.removed && !u.defeated

// Non-roll decisions only. A rejected move/payment never changes the live state.
function legal(c: Combat, cmd: Input) {
  try {
    stepCombat(c, cmd)
    return true
  } catch (e) {
    if (!(e instanceof Error)) throw e
    return false
  }
}
// Deployment requires an explicit list even when every Activated Boon is off.
function activationChoices(u: Unit) {
  const result: Record<string, string[]> = {}
  const choices: { name: string; boon: string }[] = []
  for (const { purchase: p } of u.catalog) {
    if (!p.labels.includes('Activated')) continue
    result[p.name] = []
    if (!p.bindings.some((b) => b.id === 'restriction.x-activation'))
      for (const condition of u.conditions.filter((x) => x.origin === p.name && x.kind === 'Boon'))
        choices.push({ name: p.name, boon: nameOf(condition) })
  }
  let variants = [result]
  for (const { name, boon } of choices)
    variants = variants.flatMap((v) => [v, { ...v, [name]: [...v[name], boon] }])
  return variants
}
function deployments(c: Combat, cmd: Extract<Input, { type: 'deploy' }>, label: string): Option[] {
  const owner = c.state.time.active
  let variants = [{ cmd, label }]
  for (const u of c.state.field.filter(
    (t) => t.id === owner || (t.owner === owner && cmd.independents?.[t.id] !== null)
  )) {
    const choices = activationChoices(u)
    if (!Object.keys(choices[0]).length) continue
    variants = variants.flatMap(({ cmd, label }) =>
      choices.map((on) => ({
        cmd: { ...cmd, activated: { ...cmd.activated, [u.id]: on } },
        label:
          label +
          ' · ' +
          (u.body?.name ?? 'Player') +
          ' · ' +
          (Object.values(on).flat().join(', ') || 'Boons Off'),
      }))
    )
  }
  return variants
}
function placements(c: Combat, legacy: boolean) {
  if (!legacy)
    return {
      title: 'Deployment',
      options: deploymentZones(c).map((zone) => {
        const form = deploymentSetup(c, zone)
        return {
          cmd: configure({ type: 'deploy', zone }, form),
          label: 'Deploy · ' + roman[zone],
          ...(hasSettings(form) ? { setup: form } : {}),
        }
      }),
    }
  // Keep the historical ordering only when reading old positional choices.
  const parts = c.state.field.filter((u) => u.owner === 'player')
  const options: Option[] = []
  const allowed = deploymentZones(c)
  for (const zone of allowed) {
    let setups: Record<string, number | null>[] = [{}]
    for (const u of parts) {
      const tags = u.body!.labels
      const choices: (number | null)[] = tags.includes('Detached') ? [...allowed] : [zone]
      if (u.body!.bindings.some((b) => b.id === 'independent.x-summon'))
        choices.splice(0, choices.length, null)
      else if (tags.includes('Summon')) choices.push(null)
      setups = setups.flatMap((s) => choices.map((z) => ({ ...s, [u.id]: z })))
    }
    for (const independents of setups) {
      const placements = parts
        .filter((u) => u.body!.labels.some((t) => ['Summon', 'Detached'].includes(t)))
        .map((u) => u.body!.name + ' ' + (roman[independents[u.id] ?? 0] || '—'))
      options.push(
        ...deployments(
          c,
          { type: 'deploy', zone, independents },
          ['Deploy · ' + roman[zone], ...placements].join(' · ')
        )
      )
    }
  }
  return { title: 'Deployment', options }
}
// Target plans cover ordinary, multi-target and area declarations. Validate
// through previewUse/stepCombat so UI enumeration cannot spend a roll.
function sets<T>(pool: readonly T[], n: number): T[][] {
  if (n === 0) return [[]]
  if (n === 1) return pool.map((item) => [item])
  if (pool.length < n) return []
  return pool.flatMap((item, i) => sets(pool.slice(i + 1), n - 1).map((rest) => [item, ...rest]))
}
// Keep archived flat decisions and fights with no targetable source in their
// original order. Source choices use the same second step as Multiremoval.
const manualRemove = (bindings: Purchase['bindings']) =>
  bindings.some((b) => ['effect.remove', 'effect.remove-bane', 'effect.remove-boon'].includes(b.id))
function stageChoices(c: Combat, bindings: Purchase['bindings'], flat: boolean) {
  return (
    stagedRemoval(bindings, flat) ||
    (!flat &&
      canTargetEnvironment(bindings) &&
      Object.values(c.state.environments).some((e) => e.interactable && e.effects.length))
  )
}
function targetPlans(c: Combat, bindings: Purchase['bindings'], staged: boolean) {
  const targets = (canTargetEnvironment(bindings) ? recipients(c.state) : c.state.field).filter(
    (t) => !t.removed
  )
  const area = bindings.find((b) => b.id === 'unique.explosive-n' || b.id === 'unique.multitarget-n')
  const explode = area?.id === 'unique.explosive-n'
  const count = bindings.find((b) => b.id === 'unique.n-targets')?.n ?? 1
  // Staged commands have one preview per target plan. Manual selections
  // are collected from those actual recipients only after the player aims.
  const remove = staged ? [] : bindings.filter((b) => lookup(b.id).label.startsWith('Remove'))
  const result: Use['choice'][] = []
  for (const zoneSet of area ? sets(zones, area.n!) : [[]]) {
    const pool = area
      ? targets.filter((u) => (u.environmentalZones ?? [u.zone]).some((z) => zoneSet.includes(z)))
      : targets
    const limit = area ? pool.length : Math.min(pool.length, count)
    const selections = explode ? [[]] : Array.from({ length: limit }, (_, i) => sets(pool, i + 1)).flat()
    for (const selected of selections) {
      const base = { targets: selected.map((t) => t.id), ...(area ? { zones: zoneSet } : {}) }
      let options: Use['choice'][] = explode
        ? [
            { ...base, includeSelf: false },
            { ...base, includeSelf: true },
          ]
        : [base]
      // Explosive recipients are locked by Zone rather than by explicit ID.
      for (const t of remove.length ? (explode ? pool : selected) : []) {
        const pool = removalPool(t.conditions, remove)
        const n = Math.min(pool.length, remove.length)
        const possible = Array.from({ length: n }, (_, i) => sets(pool, i + 1)).flat()
        options = options.flatMap((choice) => [
          choice,
          ...possible.map((selected) => ({ ...choice, remove: { ...choice.remove, [t.id]: selected } })),
        ])
      }
      result.push(...options)
    }
  }
  return result
}
function uses(c: Combat, u: Unit, reaction: boolean, flat = false, legacy = false) {
  const options: Option[] = []
  for (const { purchase: p } of u.catalog) {
    if (p.fn !== (reaction ? 'Reaction' : 'Action') || p.labels.includes('Automatic')) continue
    if (c.stage === 'deploymentSkills' && !p.labels.includes('Deployment')) continue
    const has = (label: string) => p.bindings.some((b) => lookup(b.id).label === label)
    if (
      reaction &&
      !has('Ignore') &&
      !canInitiate(
        p.bindings.map(concrete),
        u,
        recipients(c.state).filter((t) => !t.removed),
        c.state.stack.at(-1)?.event
      )
    )
      continue
    const damage = p.bindings.map((b) => lookup(b.id)).filter((t) => t.category === 'Damage')
    const attribute = has('Exhausting N')
      ? (p.bindings.find((b) => lookup(b.id).label === 'Exhausting N')?.n ?? 1)
      : 1
    const omit = p.bindings.flatMap((b, i) => (b.id.startsWith('restriction.') ? [i] : []))
    const original = stageChoices(c, p.bindings, flat)
    const staged = original || (u.allied && !legacy && manualRemove(p.bindings))
    const choices = targetPlans(c, p.bindings, staged)
    if (has('Interpose') && reaction)
      choices.push(...choices.map((choice) => ({ ...choice, interpose: true })))
    const deferred = has('Explosive N')
      ? [true, false].map((includeSelf) => ({ targets: [], deferTargets: true, includeSelf }))
      : [{ targets: [], deferTargets: true }]
    if (has('Delayed N')) choices.push(...deferred)
    if (has('Delay')) {
      const locked = choices.slice()
      for (const delayUntil of [
        { type: 'roundEnd', number: c.state.time.round },
        { type: 'indefinite' },
      ] as const) {
        choices.push(
          ...locked.map((v) => ({ ...v, delayUntil })),
          ...deferred.map((v) => ({ ...v, delayUntil }))
        )
      }
    }
    if (has('Ignore')) choices.push(...choices.flatMap((v) => omit.map((i) => ({ ...v, omit: [i] }))))
    const own = u.owner
      ? Array.from({ length: Math.min(attribute, u.ap) + 1 }, (_, i) => Math.min(attribute, u.ap) - i)
      : [undefined]
    const free = has('Innate') ? [true] : has('N Free') ? [true, false] : [false]
    for (const base of choices)
      for (const kind of damage.length > 1 ? damage : [undefined])
        for (const f of free)
          for (const ownAP of own) {
            const choice = { ...base, ...(kind ? { damage: kind.label } : {}), free: f, ownAP }
            const cmd: Use = { type: 'use', id: u.id, name: p.name, choice }
            let preview
            try {
              preview = previewUse(c, cmd)
            } catch (e) {
              if (!(e instanceof Error)) throw e
              continue
            }
            const menu = staged ? removalMenu(recipients(c.state), preview.parts, p.bindings) : undefined
            // A resolved event cannot receive opposition. Keep a combined
            // Reaction when its selected targets still get another effect.
            if (
              reaction &&
              c.state.stack.at(-1)?.event.resolved &&
              has('Defend') &&
              !menu &&
              !preview.parts.some((part) =>
                part.effects.some(({ effect }) => !['Defend', 'Oppose', 'Support'].includes(effect.kind))
              )
            )
              continue
            if (menu && !u.allied) {
              const wanted = helpfulRemovals(
                menu,
                (id) => member(c, id)?.allied === u.allied,
                (item) =>
                  c.state.environments[item.target]
                    ? removalValue(c, u, item.target, [item], 5)
                    : undefined
              )
              if (wanted.length) {
                cmd.choice.remove = selection(menu.removals, wanted)
                preview = previewUse(c, cmd)
              }
            }
            const detail = [
              choice.damage,
              choice.omit && 'Ignore ' + tagText(p.labels[choice.omit[0]]),
              choice.interpose && 'Interpose',
              choice.zones?.map((z) => roman[z]).join(' '),
              choice.includeSelf === undefined
                ? ''
                : choice.includeSelf
                  ? 'Include Self'
                  : 'Exclude Self',
              ...Object.values(choice.remove ?? {})
                .flat()
                .map((x) => x.name),
              choice.delayUntil?.type === 'indefinite' ? 'Hold' : choice.delayUntil ? 'Round End' : '',
              choice.deferTargets &&
                (p.bindings.some((b) => b.id.startsWith('effect.remove'))
                  ? 'Choose Targets & Removals Later'
                  : 'Choose Targets Later'),
            ].filter(Boolean)
            options.push({
              cmd,
              label: [p.name, ...detail].join(' · '),
              skill: p,
              ...(u.allied ? menu : undefined),
              ...(menu && !original ? { stagedSingle: true } : {}),
              preview,
              target: choice.targets[0],
            })
          }
  }
  return options
}
function special(c: Combat, u: Unit, legacy: boolean): Option[] {
  const options: Option[] = [],
    id = u.id
  function add(cmd: Input, label: string) {
    if (legal(c, cmd)) options.push({ cmd, label })
  }
  for (const condition of u.conditions) {
    if (condition.label === 'Disable X' && condition.x)
      for (const payer of u.owner ? [id, u.owner] : [id])
        add({ type: 'reduceDisable', id, payer, skill: condition.x }, 'Reduce Disable · ' + condition.x)
  }
  for (const { purchase: p } of u.catalog) {
    if (p.labels.includes('Activated')) {
      const price = p.bindings.find((b) => b.id === 'restriction.x-activation')?.x
      const cost =
        typeof price === 'object' && price.id === 'restriction.draining-n'
          ? ' · ' + price.n + ' Damage'
          : ''
      for (const enable of [false, true]) {
        const names = u.conditions.filter((x) => x.origin === p.name && !!x.off === enable).map(nameOf)
        for (const boons of [...names.map((n) => [n]), ...(names.length > 1 ? [names] : [])]) {
          const cmd: Input = { type: 'activate', id, name: p.name, boons, enable }
          const label =
            (enable ? 'Enable ' : 'Disable ') + p.name + (enable ? cost : '') + ' · ' + boons.join(', ')
          if (
            !legacy &&
            u.allied &&
            u.owner &&
            enable &&
            typeof price === 'object' &&
            price.id === 'restriction.exhausting-n'
          ) {
            const owner = member(c, u.owner)
            const splits = payers(
              price.n!,
              u.ap,
              owner.ap,
              !!owner.removed || owner.defeated || !!u.body?.labels.includes('Self-Directed')
            )
            if (splits.length > 1) {
              for (const { own } of splits) {
                const paid = { ...cmd, ownAP: own }
                if (legal(c, paid)) options.push({ cmd: paid, label, splitActivation: true })
              }
              continue
            }
          }
          add(cmd, label)
        }
      }
    }
    if (p.labels.includes('Transferable')) {
      for (const t of c.state.field.filter((t) => t.allied && available(t) && t.id !== id))
        for (const payer of [id, t.id])
          add({ type: 'transfer', from: id, to: t.id, payer, name: p.name }, 'Give ' + p.name)
    }
  }
  return options
}
// A delayed Skill may require its first target choice at release. Ask the
// same rules engine that will consume the command, without spending another roll.
function releaseOptions(
  c: Combat,
  cmd: Extract<Input, { type: 'release' | 'resolve' }>,
  label: string,
  flat: boolean,
  legacy: boolean
) {
  const result: Option[] = []
  if (legal(c, cmd)) return [{ cmd, label }]
  const job = windowFor(c.state).pending[cmd.index]
  const item =
    cmd.type === 'release' ? c.state.skills[cmd.index] : job?.kind === 'delay' ? job.item : undefined
  if (!item || !('use' in item.rolled) || !item.rolled.use.plan) return result
  const { bindings, includeSelf } = item.rolled.use.plan
  const original = stageChoices(c, bindings, flat)
  const staged = original || (!legacy && manualRemove(bindings))
  for (const { targets, zones, remove, includeSelf: eligible } of targetPlans(c, bindings, staged)) {
    if (eligible !== undefined && eligible !== !!includeSelf) continue
    const action = { ...cmd, choice: { targets, zones, remove } }
    if (!legal(c, action)) continue
    let menu: RemovalMenu | undefined
    if (staged) {
      const { use, deployment } = item.rolled
      const actor = member(c, use.source)
      const present = relativeField(recipients(c.state), actor).filter((t) => !deployment || t.allied)
      const { parts } = chooseTargets(use, actor, present, action.choice)
      menu = removalMenu(recipients(c.state), parts, bindings)
    }
    result.push({
      cmd: action,
      ...menu,
      ...(menu && !original ? { stagedSingle: true } : {}),
      target: targets[0],
      label: [
        label,
        zones?.map((z) => roman[z]).join(' '),
        ...Object.values(remove ?? {})
          .flat()
          .map((c) => c.name),
      ]
        .filter(Boolean)
        .join(' · '),
    })
  }
  return result
}
function actions(c: Combat, owner = 'player', flat = false, legacy = false) {
  const options: Option[] = []
  const deployment = c.stage === 'deploymentSkills'
  for (const u of c.state.field.filter((u) => (u.owner ?? u.id) === owner)) {
    const id = u.id
    if (!deployment && u.body?.labels.includes('Summon')) {
      const destinations = !u.removed
        ? [null]
        : u.body.labels.includes('Detached')
          ? zones
          : [member(c, owner).zone]
      const form = { units: [{ id, initial: startingBoons(u) }] }
      for (const zone of destinations)
        for (const on of zone === null
          ? [{}]
          : legacy || !u.allied
            ? activationChoices(u)
            : [form.units[0].initial]) {
          const activated = Object.keys(on).length ? on : undefined
          const cmd: Input = { type: 'summon', id, zone, ...(activated ? { activated } : {}) }
          if (legal(c, cmd))
            options.push({
              cmd,
              ...(zone !== null && !legacy && u.allied && hasSettings(form) ? { setup: form } : {}),
              label:
                zone === null
                  ? 'Withdraw'
                  : destinations.length > 1
                    ? 'Summon · ' +
                      roman[zone] +
                      (activated
                        ? ' · ' + (Object.values(activated).flat().join(', ') || 'Boons Off')
                        : '')
                    : 'Summon' +
                      (activated
                        ? ' · ' + (Object.values(activated).flat().join(', ') || 'Boons Off')
                        : ''),
            })
        }
    }
    if (!available(u)) continue
    options.push(...uses(c, u, false, flat, legacy))
    if (deployment) continue
    options.push(...special(c, u, legacy))
    for (const payer of u.owner ? [id, u.owner] : [id]) {
      if (!member(c, payer).ap) continue
      for (const zone of [u.zone - 1, u.zone + 1]) {
        const cmd: Input = { type: 'move', id, zone, payer }
        if (legal(c, cmd)) options.push({ cmd, label: 'Move · ' + roman[zone] })
      }
    }
  }
  if (deployment && !options.length) return automatic({ type: 'end' })
  c.state.skills.forEach((s, index) => {
    const cmd: Input = { type: 'release', index }
    if (s.rolled.use.tags.includes('Delay') && (member(c, s.owner).owner ?? s.owner) === owner)
      options.push(...releaseOptions(c, cmd, 'Release · ' + JSON.parse(s.rolled.key)[1], flat, legacy))
  })
  options.push({ label: deployment ? 'Finish Deployment' : 'End Turn', cmd: { type: 'end' } })
  return { title: deployment ? 'Deployment Skills' : 'Your Turn', options }
}

// Before Review 57, optional single-target skips followed all ordinary
// choices. This order is needed only to interpret recorded positional picks.
export function decision(c: Combat, flat = false, legacy = flat): Decision {
  const next = pendingDecision(c, flat, legacy)
  if (!legacy) return next
  const key = (cmd: Input) => {
    if ((cmd.type === 'use' || cmd.type === 'release' || cmd.type === 'resolve') && cmd.choice)
      return JSON.stringify({ ...cmd, choice: { ...cmd.choice, remove: undefined } })
  }
  const selectable = new Set<string>()
  for (const { cmd } of next.options) {
    if ((cmd.type === 'use' || cmd.type === 'release' || cmd.type === 'resolve') && cmd.choice?.remove)
      selectable.add(key(cmd)!)
  }
  if (!selectable.size) return next
  const skipped: Option[] = []
  const options = next.options.filter((o) => {
    const cmd = o.cmd
    if (
      (cmd.type === 'use' || cmd.type === 'release' || cmd.type === 'resolve') &&
      cmd.choice &&
      !cmd.choice.remove &&
      selectable.has(key(cmd)!)
    ) {
      skipped.push({ ...o, label: o.label + ' · Skip optional Remove' })
      return false
    }
    return true
  })
  return { ...next, options: [...options, ...skipped] }
}
function pendingDecision(c: Combat, flat: boolean, legacy: boolean): Decision {
  const s = c.state,
    actor = member(c, s.time.active)
  if (finished(c)) return { title: 'Encounter Complete', options: [] }
  if (c.stage === 'defeat')
    return {
      title: 'Death or Consequence',
      options: [
        { cmd: { type: 'death' }, label: 'Death' },
        { cmd: { type: 'accept' }, label: 'Accept Flaw' },
      ],
    }
  if (c.stage === 'confirm')
    return {
      title: 'End This Run?',
      options: [
        { cmd: { type: 'cancel' }, label: 'Go Back' },
        { cmd: { type: 'confirm' }, label: 'Confirm Death' },
      ],
    }
  if (c.critical) {
    const { id, name } = c.critical.use
    const actor = member(c, id)
    if (
      !actor.allied ||
      actor.catalog.some((i) => i.purchase.name === name && i.purchase.labels.includes('Automatic'))
    )
      return automatic(decide(c))
    return c.critical.roll.degrees >= 0
      ? {
          title: 'Critical Success',
          options: [
            ...(c.critical.roll.degrees
              ? [{ cmd: { type: 'critical', effect: 'double' } as const, label: 'Double Degrees' }]
              : []),
            ...(!c.critical.use.choice.free && c.stage !== 'deploymentSkills'
              ? [{ cmd: { type: 'critical', effect: 'free' } as const, label: 'Spend No AP' }]
              : []),
            { cmd: { type: 'critical', effect: 'flair' }, label: 'Next Roll Advantage' },
          ],
        }
      : {
          title: 'Critical Failure',
          options: [
            { cmd: { type: 'critical', effect: 'own' }, label: 'Lose Own AP' },
            { cmd: { type: 'critical', effect: 'owner' }, label: 'Lose the Owner’s AP' },
          ],
        }
  }
  if (c.stage === 'deploy') {
    if (actor.allied) return placements(c, legacy)
    const base = deployment(c, actor, deploymentZones(c))
    // The AI always took the all-on variant. Keep its chosen placements.
    const activated = Object.fromEntries(
      s.field
        .filter((u) => u.id === actor.id || (u.owner === actor.id && base.independents[u.id] !== null))
        .map((u) => [u.id, startingBoons(u)] as const)
        .filter(([, b]) => Object.keys(b).length)
    )
    return automatic({ ...base, ...(Object.keys(activated).length ? { activated } : {}) })
  }
  const w = windowFor(s)
  if (w.compel && actor.allied && w.compel.payers.length > 1) {
    const { id, payers } = w.compel
    return {
      title: 'Compel',
      options: payers.map((payer) => ({ cmd: { type: 'compel', id, payer }, label: 'Lose 1 AP' })),
    }
  }
  if (w.required.length || w.compel) return automatic(decide(c))
  if (
    w.pending.some((job) => job.kind === 'delay' && 'use' in job.item.rolled && job.item.rolled.use.plan)
  ) {
    const options = w.pending.flatMap((job, index) =>
      releaseOptions(
        c,
        { type: 'resolve', index },
        job.kind === 'delay' && 'use' in job.item.rolled
          ? 'Delayed · ' + JSON.parse(job.item.rolled.key)[1]
          : 'Resolve Effect ' + (index + 1),
        flat,
        legacy
      )
    )
    if (options.length === 1 && !options[0].removals) return automatic(options[0].cmd)
    if (options.length)
      return { title: w.pending.length === 1 ? 'Choose Target' : 'Resolve First', options }
  }
  if (w.pending.length > 1)
    return {
      title: 'Resolve First',
      options: w.pending.map((j, index): Option => {
        const cmd: Input = { type: 'resolve', index }
        if (j.kind === 'pulse') {
          const effect = [j.pulse.x, j.pulse.effect].filter(Boolean).join(' ')
          return { cmd, label: effect + ' · ' + j.pulse.degrees + ' Degrees', target: j.target }
        }
        const { rolled, targets, owner } = j.item
        if ('condition' in rolled)
          return {
            cmd,
            label: 'Delayed ' + nameOf(rolled.condition) + ' · Magnitude ' + rolled.condition.magnitude,
            target: targets?.[0],
          }
        return { cmd, label: 'Delayed · ' + JSON.parse(rolled.key)[1], target: targets?.[0] ?? owner }
      }),
    }
  if (w.pending.length) return automatic({ type: 'resolve', index: 0 })
  const frame = s.stack.at(-1)
  if (frame) {
    const event = frame.event
    const options = s.field
      .filter((u) => u.allied && available(u))
      .flatMap((u) => uses(c, u, true, flat, legacy))
    // An observer need not be targeted. All responses go through the
    // same declaration, preview, timing and AP gates as a player's.
    const responses = s.field
      .filter((u) => !u.allied && available(u))
      .flatMap((u) => uses(c, u, true, flat, legacy))
    const response = best(c, responses)
    if (response) return automatic(response)
    if (options.length)
      return {
        title: w.phase === 'before' ? 'Reaction' : 'After Resolution',
        options: [...options, { label: 'Pass', cmd: { type: 'pass' } }],
      }
    if (event.tags.includes('Automatic')) return automatic({ type: 'pass' })
    if (
      w.phase === 'before' &&
      frame.movement === undefined &&
      event.tags.includes('Move') &&
      member(c, event.source)?.allied
    ) {
      const id = event.targets[0]
      const steps: Option[] = zones
        .map((zone) => ({
          cmd: { type: 'pass' as const, choices: { destinations: { [id]: zone } } },
          label: 'Zone ' + roman[zone],
        }))
        .filter((x) => legal(c, x.cmd))
      // Failure accepts any destination but cannot actually move.
      if (steps.some((x) => member(stepCombat(c, x.cmd), id).zone !== member(c, id).zone))
        return { title: 'Move To', options: steps }
    }
    if (
      !event.resolved &&
      frame.movement === undefined &&
      event.tags.includes('Move') &&
      member(c, event.source)?.allied === false
    ) {
      const destinations: Record<string, number> = {}
      for (const id of event.targets) {
        const legalZones = zones.filter((z) =>
          legal(c, { type: 'pass', choices: { destinations: { ...destinations, [id]: z } } })
        )
        const from = member(c, id).zone
        const z = legalZones.sort(
          (a, b) => moveScore(c, id, b) - moveScore(c, id, a) || Math.abs(a - from) - Math.abs(b - from)
        )[0]
        if (z !== undefined) destinations[id] = z
      }
      if (Object.keys(destinations).length) return automatic({ type: 'pass', choices: { destinations } })
    }
    return automatic({ type: 'pass' })
  }
  if (w.health.length > 1)
    return {
      title: 'Roll Health First',
      options: w.health.map((id) => ({
        cmd: { type: 'universal', id, name: 'Health' },
        label: 'Roll Health',
      })),
    }
  if (w.health.length || w.stamina) return automatic(decide(c))
  if (actor.allied) return actions(c, 'player', flat, legacy)
  return automatic(planTurn(c, actor, actions(c, actor.id).options))
}
