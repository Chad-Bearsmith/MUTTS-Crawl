import { ai, controller, start, step, type State } from './engine.ts'

const version = { format: 1, rules: '1.1.33', setting: 'bellwater', revision: 2 }
export function serialize(s: State) {
  return JSON.stringify({ ...version, seed: s.seed, commands: s.commands })
}
export function readSave(json: string) {
  const data = JSON.parse(json)
  // Revision 1 duels are solo. The old command stream is unchanged.
  if (
    data?.revision === 1 &&
    Array.isArray(data.commands) &&
    !data.commands.some((cmd: unknown) => typeof cmd !== 'string' || cmd.startsWith('bring:'))
  )
    data.revision = 2
  for (const [key, value] of Object.entries(version))
    if (data?.[key] !== value) throw Error('Unsupported save version')
  if (!Array.isArray(data.commands) || data.commands.length > 10000) throw Error('Invalid command list')
  let state = start(data.seed)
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
