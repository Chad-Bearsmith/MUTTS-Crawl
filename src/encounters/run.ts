import { priorGenerator } from '../rules/archetypes/variation.ts'
import type { Party } from '../rules/party.ts'
import { combat, reportStep, type Combat } from '../rules/combat.ts'
import { freshEntry, record, type Entry } from './journal.ts'
import { cast, type Look } from './cast.ts'
import { picked, type PickIndex } from './removals.ts'
import { decision, type Decision } from './decisions.ts'
import { expedition, type Contract } from './generate.ts'

// Only decisions with a changed ordering need a marker. Even an unrelated
// Move or End Turn on such a menu can have a different index than in 0.8.15.
export type RecordedPick = PickIndex | { targetsFirst: PickIndex } | { controls: PickIndex }
const controls = (d: Decision) => d.options.some((o) => o.setup || o.stagedSingle || o.splitActivation)
const compact = (next: Decision) => next.options.some((o) => o.limit)
export function recordPick(run: Run, pick: PickIndex): RecordedPick {
  if (controls(run.next)) return { controls: pick }
  return compact(run.next) ? { targetsFirst: pick } : pick
}
export type Run = {
  stage?: import('../bellwater.ts').Region
  belfry?: { mist?: number; kiln?: boolean }
  contract: Contract
  combat: Combat
  cast: Record<string, Look>
  tiers: Record<string, import('../rules/creation.ts').EnemyPackage>
  picks: RecordedPick[]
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
  specialistBuild?: Party['build'],
  sources?: Combat['state']['environments']
): Run {
  // Journey has already purchased its own party. Standalone encounter
  // files through v13 have no party snapshot and use the older draft.
  const spec = expedition(
    contract,
    prior?.build,
    specialistBuild,
    prior?.variedFlaws,
    false,
    prior?.progressiveEnemies
  )
  if (sources) spec.environments = structuredClone(sources)
  else if (belfry?.mist)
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

// Store only presented decision and condition indexes. Replay mandatory events and AI
// from the seed. Neither an import nor the UI can inject a roll or combatant.
export function play(run: Run, pick?: PickIndex, beats?: Beat[]): Run {
  if (run.next.auto ? pick !== undefined : pick === undefined) throw Error('Unexpected input')
  const selectedPick = pick === undefined ? undefined : picked(run.next.options, pick)
  let cmd = run.next.auto ?? selectedPick?.cmd
  if (!cmd) throw Error('Unavailable decision')
  const log = run.log.slice()
  const picks = pick === undefined ? run.picks : [...run.picks, recordPick(run, pick)]
  // Restore the last Action's command panel from the legal input alone.
  // Never redirect the cursor to a Reaction or an AI-controlled target.
  const selected = selectedPick?.option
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
// Only an unmarked historical pick on a changed menu uses the old order.
// Resume immediately with compact choices after the saved pick has run.
export function replayPick(run: Run, saved: RecordedPick, beats?: Beat[]) {
  if (typeof saved === 'object' && saved && 'controls' in saved) {
    if (!controls(run.next) || saved.controls == null) throw Error('Invalid controls')
    return play(run, saved.controls, beats)
  }
  if (controls(run.next)) run = { ...run, next: decision(run.combat, false, true) }
  if (typeof saved === 'object' && saved && 'targetsFirst' in saved) {
    if (!compact(run.next) || saved.targetsFirst == null) throw Error('Invalid targeting decision')
    return play(run, saved.targetsFirst, beats)
  }
  if (compact(run.next)) return play({ ...run, next: decision(run.combat, true) }, saved, beats)
  return play(run, saved, beats)
}
export function startContract(
  contract: Contract,
  prior?: Party,
  allies?: Record<string, Look>,
  belfry?: Run['belfry'],
  specialistBuild?: Party['build'],
  sources?: Combat['state']['environments']
) {
  const run = begin(contract, prior, allies, belfry, specialistBuild, sources)
  return run.next.auto ? play(run) : run
}
const previous = 'encounters-v11'
const expanded = 'encounters-v12'
export const slot = 'encounters-v14'
export function exportRun(s: Run) {
  const { legacy, ...contract } = s.contract
  return JSON.stringify({
    version: legacy === true ? previous : legacy === priorGenerator ? expanded : slot,
    ...contract,
    picks: s.picks,
  })
}
export function importRun(json: string) {
  const { version, seed, choice, kind, picks } = JSON.parse(json)
  if (
    (version !== slot && version !== previous && version !== expanded) ||
    !Array.isArray(picks) ||
    picks.length > 10000 ||
    picks.some(
      (p) =>
        p == null ||
        (version === previous && typeof p !== 'number' && !(typeof p === 'object' && 'controls' in p))
    )
  )
    throw Error('Invalid encounter save')
  let run = startContract({
    seed,
    choice,
    kind,
    ...(version === previous
      ? { legacy: true as const }
      : version === expanded
        ? { legacy: priorGenerator }
        : {}),
  })
  for (const p of picks) run = replayPick(run, p)
  return run
}
