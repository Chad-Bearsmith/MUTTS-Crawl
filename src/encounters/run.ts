import type { Party } from '../rules/party.ts'
import { combat, reportStep, type Combat, type Input } from '../rules/combat.ts'
import { active, nameOf } from '../rules/conditions.ts'
import { cast, type Look } from './cast.ts'
import { decision, member, type Decision } from './decisions.ts'
import { expedition, roman, type Contract } from './generate.ts'

export type Run = {
  stage?: import('../bellwater.ts').Region
  belfry?: { mist?: number; kiln?: boolean }
  contract: Contract
  combat: Combat
  cast: Record<string, Look>
  tiers: Record<string, import('../rules/creation.ts').EnemyPackage>
  picks: number[]
  lastAction?: { id: string; name: string; target?: string }
  log: string[]
  next: Decision
}
export function begin(
  contract: Contract,
  prior?: Party,
  allies?: Record<string, Look>,
  belfry?: Run['belfry'],
  specialistBuild?: Party['build']
): Run {
  const spec = expedition(contract, prior?.build, specialistBuild)
  if (belfry?.mist)
    spec.environments = {
      Mist: {
        zones: [belfry.mist],
        interactable: false,
        effects: [{ kind: 'Bane', label: 'Blind', magnitude: 5 }],
      },
    }
  const c = combat(spec, prior?.field),
    art = cast(c, contract.kind, allies)
  const tiers = Object.fromEntries(spec.enemies.map((e, i) => [e.id, spec.tiers[i]]))
  const log = c.order.map((o) => art[o.id].name + ' · Initiative ' + o.score)
  return { belfry, contract, combat: c, cast: art, tiers, picks: [], log, next: decision(c) }
}
export function eventName(c: Combat) {
  const frame = c.state.stack.at(-1)
  if (!frame) return ''
  const [id, name, kind] = JSON.parse(frame.skill)
  return !id ? (kind === 'Damage' ? 'Recurring' : 'Regenerate') : (name ?? 'Move')
}

export type Beat = {
  combat: Combat
  text: string
  defend?: string
  attack?: string
  missed: string[]
  changes: Record<string, number>
}
function describe(
  run: Run,
  cmd: Input,
  { next, result }: ReturnType<typeof reportStep>
): Beat | undefined {
  const prev = run.combat,
    before = prev.state
  const actor = 'id' in cmd ? cmd.id : (prev.critical?.use.id ?? before.time.active)
  const who = (id: string) => run.cast[id]?.name ?? id
  const frame = before.stack.at(-1)
  const lines: string[] = []
  const missed: string[] = []
  const changes: Record<string, number> = {}
  const used = cmd.type === 'use' ? cmd : prev.critical?.use
  let defend: string | undefined
  let attack: string | undefined
  if (used) {
    const roll =
      next.critical?.roll ??
      (result && typeof result === 'object' && 'degrees' in result ? result : undefined)
    const tags =
      member(prev, used.id).catalog.find((i) => i.purchase.name === used.name)?.purchase.labels ?? []
    const target = [
      used.choice.zones?.map((z) => 'Zone ' + roman[z]).join(', '),
      used.choice.targets.map(who).join(', '),
    ]
      .filter(Boolean)
      .join(' · ')
    if (tags.includes('Defend') && !next.critical) defend = used.id
    if (tags.includes('Attack') && !next.critical) attack = used.id
    const extra =
      cmd.type === 'critical'
        ? {
            double: 'Double Degrees',
            free: 'Spend No AP',
            flair: 'Advantage',
            own: 'Lose Own AP',
            owner: 'Lose Owner AP',
          }[cmd.effect]
        : ''
    lines.push(
      who(used.id) +
        ' · ' +
        (member(prev, used.id).catalog.find((i) => i.purchase.name === used.name)?.purchase
          .displayName ?? used.name) +
        (target && target !== who(used.id) ? ' → ' + target : '') +
        (extra ? ' · ' + extra : '') +
        (roll
          ? ' · ' +
            (roll.critical ? 'Critical ' : '') +
            'Roll ' +
            roll.used +
            ' · Degrees ' +
            roll.degrees
          : '') +
        (used.choice.delayUntil ? ' · Delayed' : '')
    )
  } else if (cmd.type === 'pass' && frame && !frame.event.resolved) {
    if (result && typeof result === 'object' && 'success' in result)
      lines.push(who(frame.event.source) + ' · ' + eventName(prev) + ' · ' + result.final)
    if (result && typeof result === 'object' && 'results' in result) {
      for (const group of result.results) {
        const effects = frame.use.parts.find((part) => part.id === group.id)!.effects
        for (const [index, out] of group.results.entries()) {
          const effect = effects[index].effect
          if (effect.kind === 'Damage' && !out.success && frame.event.tags.includes('Attack'))
            missed.push(group.id)
          const label =
            effect.kind === 'Damage'
              ? effect.label + ' Damage'
              : 'condition' in effect
                ? nameOf(effect.condition)
                : effect.kind
          if (effect.kind === 'Move' && out.success) continue
          lines.push(
            who(group.id) +
              ' · ' +
              label +
              ' · ' +
              (out.success ? out.final : 'Failed') +
              (effects[index].wait ? ' · Delayed' : '')
          )
        }
      }
    }
  } else if (cmd.type === 'task') lines.push(who(actor) + ' · ' + cmd.name)
  else if (cmd.type === 'summon') lines.push(who(actor) + (cmd.zone ? ' deployed' : ' withdrawn'))
  else if (cmd.type === 'activate')
    lines.push(who(actor) + ' · ' + cmd.name + (cmd.enable ? ' activated' : ' deactivated'))
  else if (cmd.type === 'end' && prev.stage === 'turn') lines.push(who(actor) + ' ended turn')
  else if (cmd.type === 'release')
    lines.push('Released ' + JSON.parse(before.skills[cmd.index].rolled.key)[1])
  else if (cmd.type === 'accept') lines.push('Survived · ' + prev.offer!.name)
  else if (cmd.type === 'confirm') lines.push('Death confirmed')
  for (const u of next.state.field) {
    const old = member(prev, u.id),
      name = who(u.id)
    if (u.zone !== old.zone && !u.removed) lines.push(name + ' · Zone ' + roman[u.zone])
    if (u.damage !== old.damage) {
      changes[u.id] = u.damage - old.damage
      lines.push(name + ' · Damage ' + u.damage + '/' + u.threshold)
    }
    if (u.defeated !== old.defeated) lines.push(name + (u.defeated ? ' Defeated' : ' recovered'))
    if (u.ap !== old.ap) lines.push(name + ' · ' + u.ap + ' AP')
    const status = active(old.conditions)
    for (const x of active(u.conditions)) {
      if (!status.some((b) => nameOf(b) === nameOf(x) && b.magnitude === x.magnitude))
        lines.push(name + ' · ' + nameOf(x) + ' · Magnitude ' + x.magnitude)
    }
  }

  if (!lines.length) return
  return { combat: next, text: lines.join('  /  '), attack, defend, missed, changes }
}

// Only the index of a presented decision is stored. Rerun mandatory events and AI
// from the seed. Neither an import nor the UI can inject a roll or combatant.
export function play(run: Run, pick?: number, beats?: Beat[]): Run {
  if (run.next.auto ? pick !== undefined : !Number.isInteger(pick)) throw Error('Unexpected input')
  let cmd = run.next.auto ?? run.next.options[pick!]?.cmd
  if (!cmd) throw Error('Unavailable decision')
  const log = run.log.slice()
  const picks = pick === undefined ? run.picks : [...run.picks, pick]
  // Restore the last Action's command panel from the legal input alone.
  // Never redirect the cursor to a Reaction or an AI-controlled target.
  const selected = pick === undefined ? undefined : run.next.options[pick]
  const lastAction =
    selected?.cmd.type === 'use' && selected.skill?.fn === 'Action'
      ? {
          id: selected.cmd.id,
          name: selected.cmd.name,
          target: selected.skill.labels.includes('Self') ? undefined : selected.target,
        }
      : selected?.cmd.type === 'end'
        ? undefined
        : run.lastAction
  let state = { ...run, lastAction }
  for (let i = 0; i < 1000; i++) {
    const step = reportStep(state.combat, cmd)
    const beat = describe(state, cmd, step)
    if (beat) {
      log.push('R' + state.combat.state.time.round + ' · ' + beat.text)
      if (
        beat.attack ||
        beat.defend ||
        beat.missed.length ||
        Object.keys(beat.changes).length ||
        cmd.type === 'move' ||
        cmd.type === 'deploy'
      )
        beats?.push(beat)
    }
    const next = decision(step.next)
    state = { ...state, combat: step.next, next, log, picks }
    if (!next.auto) return state
    cmd = next.auto
  }
  throw Error('Automatic command limit at seed ' + run.contract.seed)
}
export function startContract(
  contract: Contract,
  prior?: Party,
  allies?: Record<string, Look>,
  belfry?: Run['belfry'],
  specialistBuild?: Party['build']
) {
  const run = begin(contract, prior, allies, belfry, specialistBuild)
  return run.next.auto ? play(run) : run
}
export const slot = 'encounters-v9'
export function exportRun(s: Run) {
  return JSON.stringify({ version: slot, ...s.contract, picks: s.picks })
}
export function importRun(json: string) {
  const { version, seed, choice, kind, picks } = JSON.parse(json)
  if (
    version !== slot ||
    !Array.isArray(picks) ||
    picks.length > 10000 ||
    picks.some((p) => !Number.isSafeInteger(p) || p < 0)
  )
    throw Error('Invalid encounter save')
  let run = startContract({ seed, choice, kind })
  for (const p of picks) run = play(run, p)
  return run
}
