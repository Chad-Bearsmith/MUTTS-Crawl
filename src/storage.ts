import { ai, controller, start, step, type State } from './engine.ts'

import { choices, generatorVersion } from './generation.ts'
const version = { format: 1, rules: '1.1.33', setting: 'bellwater', revision: 4 }
export function serialize(s: State) {
  return JSON.stringify({
    ...version,
    seed: s.seed,
    commands: s.commands,
    generator: s.builds ? generatorVersion : undefined,
    choice: s.builds?.choice,
  })
}
export function readSave(json: string) {
  const data = JSON.parse(json)
  // Legacy solo and single-Independent command streams replay unchanged.
  if (data?.revision === 1 || data?.revision === 2 || data?.revision === 3) {
    const revision = data.revision
    if (
      data.generator !== undefined ||
      data.choice !== undefined ||
      !Array.isArray(data.commands) ||
      data.commands.some(
        (cmd: unknown) =>
          typeof cmd !== 'string' ||
          (revision < 3 && cmd.startsWith('toggle:')) ||
          (revision === 1 && cmd.startsWith('bring:'))
      )
    )
      throw Error('Unsupported legacy command')
    data.revision = version.revision
  }
  for (const [key, value] of Object.entries(version))
    if (data?.[key] !== value) throw Error('Unsupported save version')
  if (!Array.isArray(data.commands) || data.commands.length > 10000) throw Error('Invalid command list')
  if (data.generator !== undefined || data.choice !== undefined) {
    if (data.generator !== generatorVersion || !choices.includes(data.choice))
      throw Error('Unknown generator or draft')
  }
  let state = start(data.seed, data.choice)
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
