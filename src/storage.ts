import { ai, controller, restoreDuel as start, restoreCommand as step, type State } from './engine.ts'

import { roster, type IndependentId } from './independent.ts'
import { choices, generatorVersion } from './generation.ts'
const version = { format: 1, rules: '1.1.33', setting: 'bellwater', revision: 7 }
export function serialize(s: State) {
  return JSON.stringify({
    ...version,
    seed: s.seed,
    commands: s.commands,
    generator: s.builds?.generator,
    fixed: !s.builds && Object.keys(s.party).length ? Object.keys(s.party) : undefined,
    choice: s.builds?.choice,
  })
}
// Before revision 5, the fixed sandbox could change the build during deployment.
// Collapse only that prefix into purchased Skills and the final [Summon] declaration.
function migrate(seed: number, revision: number, commands: string[]) {
  const ids = new Set<IndependentId>()
  let withdrawn = false
  const first = start(seed).first
  const offset = first === 1 ? 1 : 0
  let i = offset
  while (i < commands.length && !commands[i].startsWith('zone')) {
    const cmd = commands[i++]
    if (cmd.startsWith('toggle:') || cmd.startsWith('bring:')) {
      const replace = cmd.startsWith('bring:')
      if (revision < (replace ? 2 : 3)) throw Error('Unsupported legacy command')
      if (replace) {
        ids.clear()
        withdrawn = false
      }
      if (cmd === 'bring:solo') continue
      const id = cmd.slice(replace ? 6 : 7) as IndependentId
      if (!roster.includes(id)) throw Error('Unknown Independent Skill')
      if (id === 'glim') withdrawn = false
      if (ids.has(id)) ids.delete(id)
      else ids.add(id)
    } else {
      const expected = (withdrawn ? 'summon' : 'withdraw') + (ids.size > 1 ? ':glim' : '')
      if (!ids.has('glim') || cmd !== expected) throw Error('Invalid legacy deployment')
      withdrawn = !withdrawn
    }
  }
  const declaration = withdrawn ? [ids.size > 1 ? 'withdraw:glim' : 'withdraw'] : []
  return {
    fixed: [...ids],
    commands: [...commands.slice(0, offset), ...declaration, ...commands.slice(i)],
  }
}
export function readSave(json: string) {
  const data = JSON.parse(json)
  const rev = data?.revision
  if (
    ![1, 2, 3, 4, 5, 6, 7].includes(rev) ||
    data.format !== version.format ||
    data.rules !== version.rules ||
    data.setting !== version.setting
  )
    throw Error('Unsupported save version')
  if (
    !Array.isArray(data.commands) ||
    data.commands.length > 10000 ||
    data.commands.some((cmd: unknown) => typeof cmd !== 'string')
  )
    throw Error('Invalid command list')
  const generated = data.generator !== undefined || data.choice !== undefined
  if (
    generated &&
    (rev < 4 ||
      !(
        data.generator === 'bellwater-1' ||
        (rev >= 5 && data.generator === 'bellwater-2') ||
        (rev >= 6 && data.generator === 'bellwater-3') ||
        (rev === 7 && data.generator === generatorVersion)
      ) ||
      !choices.includes(data.choice))
  )
    throw Error('Unknown generator or draft')
  if (data.fixed !== undefined && (generated || rev < 5 || !Array.isArray(data.fixed)))
    throw Error('Invalid fixed build')
  if (rev < 5 && !generated) Object.assign(data, migrate(data.seed, rev, data.commands))
  let state = start(data.seed, data.choice, data.fixed, data.generator)
  for (const cmd of data.commands) {
    if (controller(state) === 1 && cmd !== ai(state)) throw Error('Unexpected enemy command')
    state = step(state, cmd)
  }
  return state
}
let connection: Promise<IDBDatabase> | undefined
async function db() {
  return (connection ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('mutts-crawl', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('runs')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  }))
}
export async function loadRun(): Promise<State | null> {
  const d = await db()
  const saved = await new Promise<string | undefined>((resolve, reject) => {
    const read = d.transaction('runs').objectStore('runs').get('current')
    read.onsuccess = () => resolve(read.result)
    read.onerror = () => reject(read.error)
  })
  return saved === undefined ? null : readSave(saved)
}
export async function saveRun(s: State) {
  const d = await db()
  return new Promise<void>((resolve, reject) => {
    const tx = d.transaction('runs', 'readwrite')
    tx.objectStore('runs').put(serialize(s), 'current')
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
  })
}
