// Exercises real declarations and turn order. These are deliberate review
// fixtures. The review supplies Unweave directly. Aftertone is a test fixture.
import { environment, sources, themes, outdoors } from '../themes/catalog.mjs'
import { begin, startContract, play } from '../../../src/encounters/run.ts'
import { generateBuild } from '../../../src/rules/starters.ts'
import { compile } from '../../../src/rules/construction.ts'
import { party } from '../../../src/rules/party.ts'
export const tool = compile(
  'Unweave',
  100,
  [
    { id: 'function.action' },
    { id: 'range.any' },
    { id: 'effect.remove' },
    { id: 'restriction.charges', n: 4 },
    { id: 'reward-unique.transferable' },
    { id: 'reward-restriction.no-improvement' },
  ],
  { purpose: 'Reward' }
)
export const examples = {}
for (const [place, lists] of [
  ...Object.entries(themes),
  ...Object.entries(outdoors).map(([p, list]) => [p, { [p]: list }]),
]) {
  for (const [title, ids] of Object.entries(lists))
    for (const id of ids) {
      const s = sources[id]
      examples[id] = { ...s, place, title, id }
    }
}
examples.clear = {
  name: 'Clear ground',
  id: 'clear',
  layouts: [''],
  place: 'Riverside Plaza',
  title: 'Clear',
}
export function scene(id, pattern, mode = 'turn', seed = 2) {
  if (mode === 'enemy') return counterplay()
  const spec = examples[id]
  const contract = { seed, kind: mode === 'crowd' ? 'Patrol' : 'Skirmish', choice: 0 }
  const b = generateBuild(seed, 0)
  b.skills.push(structuredClone(tool))
  if (mode === 'delay')
    b.skills.push(
      compile('Aftertone', 150, [
        { id: 'function.action' },
        { id: 'range.any' },
        { id: 'effect.remove' },
        { id: 'unique.delay' },
      ])
    )
  const dungeon = themes[spec.place] ? { kiln: spec.place === 'Sunken Kiln' } : undefined
  const env = environment(id, pattern)
  let run = startContract(
    contract,
    mode === 'crowd' ? undefined : party(b, seed),
    undefined,
    dungeon,
    undefined,
    env
  )
  if (mode === 'deploy') return run
  const opts = run.next.options
  const wanted = Number(pattern[0] || 2)
  const first = opts.findIndex((x) => x.cmd.type === 'deploy' && x.cmd.zone === wanted)
  run = play(run, first < 0 ? 0 : first)
  if (mode === 'turn' || mode === 'delay')
    run.lastAction = { id: 'player', name: mode === 'delay' ? 'Aftertone' : 'Unweave' }
  return run
}

// One observed turn from the controlled series. Replay player inputs only.
// The actor, target, choice of Bane and results come from normal decisions.
function counterplay() {
  let run = begin(
    { seed: 311244, choice: 1, kind: 'Patrol' },
    undefined,
    undefined,
    { kiln: true },
    undefined,
    environment('haul', '2')
  )
  for (const foe of run.combat.state.field.filter((u) => !u.allied && !u.owner))
    foe.catalog.push({
      purchase: structuredClone(tool),
      inherited: false,
      uses: { count: 0, free: 0, permanent: 0 },
    })
  for (const pick of [0, 1, 1, 1, 1]) run = play(run, pick)
  const beats = []
  run = play(run, 0, beats)
  const results = beats.filter((t) => t.confirm)
  const first = results.findIndex(
    (t) => t.entry.title === tool.name && t.entry.targets.includes('Haul Chain')
  )
  if (first < 0) throw Error('Enemy example changed')
  run.review = results.slice(first)
  return run
}
