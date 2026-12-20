import type { Party } from '../rules/party.ts'
import { combat, reportStep, type Combat } from '../rules/combat.ts'
import { freshEntry, record, type Entry } from './journal.ts'
import { cast, type Look } from './cast.ts'
import { decision, type Decision } from './decisions.ts'
import { expedition, type Contract } from './generate.ts'

export type Run = {
  stage?: import('../bellwater.ts').Region
  belfry?: { mist?: number; kiln?: boolean }
  contract: Contract
  combat: Combat
  cast: Record<string, Look>
  tiers: Record<string, import('../rules/creation.ts').EnemyPackage>
  picks: number[]
  lastAction?: { id: string; name: string; target?: string }
  log: Entry[]
  review?: Beat[]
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
  const log = c.order.map((o) => freshEntry(c, o.id, 'Initiative ' + o.score))
  return { belfry, contract, combat: c, cast: art, tiers, picks: [], log, next: decision(c) }
}
export type Beat = {
  combat: Combat
  log: Entry[]
  entry: Entry
  confirm: boolean
  defend?: string
  attack?: string
  facing: { source: string; targets: readonly string[] }
  changes: Record<string, number>
}

// A beat captures only what has happened at that point. A later command in
// the same automatic chain must never leak into an earlier result or log.
function animate(beats: Beat[], combat: Combat, log: Entry[], entry: Entry) {
  const changes: Record<string, number> = {}
  for (const c of entry.changes) if (c.kind === 'Damage') changes[c.id] = c.after! - c.before!
  const { source, targets } = entry
  const attack = entry.pending && entry.forecast.some((t) => t.kind === 'Damage') ? source : undefined
  const defend = entry.pending && entry.forecast.some((t) => t.kind === 'Defend') ? source : undefined
  const hit = entry.results.some((t) => t.kind === 'Damage')
  const confirm = !!entry.action && !entry.pending
  const moving = entry.changes.some((c) => c.kind === 'Zone')
  if (!attack && !defend && !hit && !confirm && !moving && !Object.keys(changes).length) return
  beats.push({
    combat,
    log: log.slice(),
    entry,
    confirm,
    changes,
    attack,
    defend,
    facing: { source, targets },
  })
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
  let state: Run = { ...run, lastAction, review: undefined }
  for (let i = 0; i < 1000; i++) {
    const step = reportStep(state.combat, cmd)
    const entry = record(log, state.combat, cmd, step)
    if (entry && beats) animate(beats, step.next, log, entry)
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
export const slot = 'encounters-v11'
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
