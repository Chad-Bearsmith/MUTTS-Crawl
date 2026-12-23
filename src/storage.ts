import { ai, controller, restoreDuel as start, step, type State } from './engine.ts'

import { choices, generatorVersion } from './generation.ts'
const version = { format: 1, rules: '1.1.42', setting: 'bellwater', revision: 12 }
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
export function readSave(json: string) {
  const data = JSON.parse(json)
  if (
    data?.revision !== version.revision ||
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
  if (generated && (data.generator !== generatorVersion || !choices.includes(data.choice)))
    throw Error('Unknown generator or draft')
  if (data.fixed !== undefined && (generated || !Array.isArray(data.fixed)))
    throw Error('Invalid fixed build')
  let state = start(data.seed, data.choice, data.fixed)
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
export async function readSlot(key: string) {
  const d = await db()
  const saved = await new Promise<string | undefined>((resolve, reject) => {
    const read = d.transaction('runs').objectStore('runs').get(key)
    read.onsuccess = () => resolve(read.result)
    read.onerror = () => reject(read.error)
  })
  return saved
}
export async function loadRun(): Promise<State | null> {
  const saved = await readSlot('current')
  if (saved === undefined) return null
  // Only recognize retired local Bellwater saves. Corrupt or newer data
  // still uses the error path so autosave cannot overwrite it.
  const data = JSON.parse(saved)
  if (
    data?.format === version.format &&
    data.setting === version.setting &&
    Number.isInteger(data.revision) &&
    data.revision >= 1 &&
    data.revision < version.revision
  )
    return null
  return readSave(saved)
}
export async function saveRun(s: State) {
  return writeSlot('current', serialize(s))
}
export async function writeSlot(key: string, value: string) {
  const d = await db()
  return new Promise<void>((resolve, reject) => {
    const tx = d.transaction('runs', 'readwrite')
    tx.objectStore('runs').put(value, key)
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
  })
}

export async function keysWithPrefix(prefix: string) {
  const d = await db()
  return new Promise<string[]>((resolve, reject) => {
    const req = d
      .transaction('runs')
      .objectStore('runs')
      .getAllKeys(IDBKeyRange.bound(prefix, prefix + '\uffff'))
    req.onsuccess = () => resolve(req.result.map(String))
    req.onerror = () => reject(req.error)
  })
}
export async function eraseSlot(key: string) {
  const d = await db()
  return new Promise<void>((resolve, reject) => {
    const tx = d.transaction('runs', 'readwrite')
    tx.objectStore('runs').delete(key)
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
  })
}

// Read the related parts of one Journey at a single IndexedDB revision.
export async function readRecords(keys: string[]): Promise<unknown[]> {
  const d = await db()
  return new Promise((resolve, reject) => {
    const tx = d.transaction('runs')
    const store = tx.objectStore('runs')
    const reads = keys.map((key) => store.get(key))
    tx.oncomplete = () => resolve(reads.map((r) => r.result))
    tx.onabort = () => reject(tx.error)
  })
}

// All writes, including a recovery copy rotation, commit or abort together.
// Guard against another tab moving the head or deleting the same Journey.
export async function commitRecords(
  guard: string,
  expected: string | undefined,
  records: [string, unknown][],
  additional?: [string, string | undefined]
) {
  const d = await db()
  return new Promise<void>((resolve, reject) => {
    const tx = d.transaction('runs', 'readwrite')
    const store = tx.objectStore('runs')
    const check = store.get(guard)
    const prior = additional ? store.get(additional[0]) : undefined
    const last = prior ?? check
    let failure: unknown
    last.onsuccess = () => {
      try {
        if (check.result !== expected || (prior && prior.result !== additional?.[1]))
          throw Error('Journey changed in another window')
        for (const [key, value] of records) {
          if (value === undefined) store.delete(key)
          else store.put(value, key)
        }
      } catch (e) {
        failure = e
        tx.abort()
      }
    }
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(failure ?? tx.error ?? Error('Save interrupted'))
  })
}
