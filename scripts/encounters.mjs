// Matched playtest for the actual encounter menu. Use only public information.
// This deliberately simple policy probes legality and timing, not ideal play.
import { startContract, play, importRun, exportRun } from '../src/encounters/run.ts'
import { kinds } from '../src/encounters/generate.ts'
import { pick } from './policy.mjs'

const count = Number(process.argv[2] ?? 40)
if (!Number.isInteger(count) || count < 1) throw Error('Expected a positive sample size')
const records = {}
function trial(contract) {
  const key = contract.kind + ' ' + (contract.choice + 1)
  const row = (records[key] ??= {
    won: 0,
    objective: 0,
    survived: 0,
    independent: 0,
    commanded: 0,
    moved: 0,
    healed: 0,
    unanswered: 0,
    maxPicks: 0,
  })
  let run = startContract(contract)
  let moved = false,
    healed = false,
    answered = false,
    commanded = false
  if (run.combat.player.independent.length) row.independent++
  while (run.next.options.length) {
    if (run.picks.length >= 500) throw Error('Exceeded 500 inputs')
    const o = pick(run)
    if (o.cmd.id?.startsWith('player/')) commanded = true
    if (o.cmd.type === 'move') moved = true
    if (o.skill?.labels.includes('Recover')) healed = true
    if (run.next.title === 'Your Turn') answered = true
    run = play(run, run.next.options.indexOf(o))
  }
  if (!Object.hasOwn(row, run.combat.stage)) throw Error('Missing decision ' + run.combat.stage)
  row[run.combat.stage]++
  row.maxPicks = Math.max(row.maxPicks, run.picks.length)
  if (commanded) row.commanded++
  if (moved) row.moved++
  if (healed) row.healed++
  if (!answered) row.unanswered++
  if (contract.seed === 1 && importRun(exportRun(run)).log.join('\n') !== run.log.join('\n'))
    throw Error('Replay mismatch')
}
for (let seed = 1; seed <= count; seed++) {
  for (const choice of [0, 1, 2])
    for (const kind of kinds) {
      try {
        trial({ seed, choice, kind })
      } catch (e) {
        console.error({ seed, choice, kind })
        throw e
      }
    }
}
console.log('Encounters per row', count, '· Total', count * kinds.length * 3)
console.table(records)
