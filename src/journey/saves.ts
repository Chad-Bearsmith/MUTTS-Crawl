import { keysWithPrefix, readRecords, commitRecords } from '../storage.ts'
import { restore, replayFile, slot, type Journey, models } from './journey.ts'
import { assemble } from './checkpoint.ts'
import { currentState, encodeState, decodeState, stateVersion, importBytes } from './direct.ts'
import { checksum } from './stateCodec.ts'

const nonce = () => Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
export const newKey = () => stateVersion + '/' + nonce()
const priorKey = (key: string) => 'previous/' + key
const bodyKey = (key: string, index: number) => 'state/' + index + '/' + key
const oldHead = (key: string) => 'latest/' + key
const oldCache = (key: string) => 'resume/' + key
type Place = { time: number; place: string }
type Frame = Place & {
  version: typeof stateVersion
  revision: string
  identity: Journey['identity']
  index: 0 | 1
  body: number
  movement?: ReturnType<typeof location>
}
export type Entry = Place & {
  key: string
  name: string
  model?: string
  expected: string | undefined
  recoveryHead?: string
  legacyHead?: string
  raw?: string
}
function native(j: Journey) {
  if (j.history.some((a) => a.type === 'explore' && a.native !== true))
    throw Error('Expected native travel')
  return j
}
export function parseSave(raw: string) {
  return JSON.parse(raw)?.version === stateVersion ? decodeState(raw) : native(restore(raw))
}
async function replayLegacy(raw: string, signal?: AbortSignal, source: 'local' | 'file' = 'file') {
  return currentState(native(await replayFile(raw, signal, source)))
}
export async function importJourney(raw: string, signal?: AbortSignal) {
  signal?.throwIfAborted()
  if (raw.length > importBytes || new TextEncoder().encode(raw).length > importBytes)
    throw Error('Import too large')
  const j =
    JSON.parse(raw)?.version === stateVersion ? decodeState(raw) : await replayLegacy(raw, signal)
  signal?.throwIfAborted()
  await storeJourney(newKey(), j)
}

// These are the only fields changed by stride, walk and wait. A movement
// write replaces the current coordinates and floor, without a chain of deltas.
function location(j: Journey) {
  const d = j.dungeon
  const { pos, foot, facing } = d ?? j.world
  return { pos, foot, facing, message: j.message, floor: d?.floors[d.level] }
}
function restoreFrame(frame: Frame, body: string) {
  if (typeof body !== 'string' || checksum(body) !== frame.body) throw Error('Damaged Journey')
  const j = decodeState(body)
  if (frame.movement) {
    const { pos, foot, facing, message, floor } = frame.movement
    const state = j.dungeon ?? j.world
    state.pos = pos
    state.foot = foot
    state.facing = facing
    if (j.dungeon && floor) j.dungeon.floors[j.dungeon.level] = floor
    j.message = message
  }
  return j
}
function header(raw: string) {
  const { check, ...frame } = JSON.parse(raw)
  if (
    frame.version !== stateVersion ||
    check !== checksum(JSON.stringify(frame)) ||
    ![0, 1].includes(frame.index)
  )
    throw Error('Damaged Journey')
  return frame as Frame
}
type Session = {
  key: string
  expected?: string
  previous?: string
  recoveryHead?: string
  index?: number
  copies: (string | undefined)[]
  last?: Journey
  legacy?: Entry
}
const sessions = new WeakMap<Journey['residents'], Session>()
let pending = Promise.resolve()
function ordered(job: () => Promise<void>) {
  const result = pending.then(job)
  pending = result.catch(() => {})
  return result
}
export function forget(entry: Entry) {
  const { key, expected, legacyHead } = entry
  return ordered(() =>
    commitRecords(
      key,
      expected,
      [key, bodyKey(key, 0), bodyKey(key, 1), priorKey(key), oldHead(key), oldCache(key)].map((k) => [
        k,
        undefined,
      ]),
      entry.recoveryHead !== undefined ? [priorKey(key), entry.recoveryHead] : [oldHead(key), legacyHead]
    )
  )
}
const supportedKey = (key: string) => key.startsWith(stateVersion + '/') || key.startsWith(slot + '/')
export async function library(manage = false) {
  // A lost primary header must not make a surviving backup invisible.
  const [primary, backups] = await Promise.all([
    keysWithPrefix('journey-v'),
    keysWithPrefix(priorKey('journey-v')),
  ])
  const keys = [...new Set([...primary, ...backups.map((k) => k.slice(priorKey('').length))])].filter(
    (key) => manage || supportedKey(key)
  )
  const items = await Promise.all(
    keys.map(async (key): Promise<Entry | undefined> => {
      const [expected, legacyHead, prior] = (await readRecords([
        key,
        oldHead(key),
        priorKey(key),
      ])) as string[]
      if (expected === undefined && prior === undefined) return
      let raw = expected
      try {
        const data = JSON.parse(expected)
        if (typeof data.raw === 'string') {
          raw = data.raw
          const head = data.revision && legacyHead ? JSON.parse(legacyHead) : undefined
          if (data.revision && !head) throw Error('Missing save head')
          raw = assemble(data, head)
          const { version, identity } = JSON.parse(raw)
          const { time, place } = head ?? data
          if (
            !key.startsWith(version + '/') ||
            !models.includes(identity.model) ||
            typeof identity.name !== 'string' ||
            typeof place !== 'string' ||
            !Number.isFinite(time)
          )
            throw Error()
          return {
            key,
            expected,
            legacyHead,
            raw,
            time,
            place: version === slot ? place : 'Earlier Playtest · Export Only',
            name: identity.name,
            model: identity.model,
          }
        }
        const { identity, time, place } = header(expected)
        return { key, expected, time, place, name: identity.name, model: identity.model }
      } catch {
        try {
          const { identity, time } = header(prior)
          return {
            key,
            expected,
            time,
            recoveryHead: prior,
            place: 'Previous save',
            name: identity.name,
            model: identity.model,
          }
        } catch {
          return {
            key,
            expected,
            legacyHead,
            raw,
            time: 0,
            place: 'Unavailable',
            name: 'Unreadable Save',
          }
        }
      }
    })
  )
  return items.filter((item): item is Entry => item !== undefined).sort((a, b) => b.time - a.time)
}
async function openState(entry: Entry) {
  const { key, expected } = entry
  const [latest, prior, a, b] = (await readRecords([
    key,
    priorKey(key),
    bodyKey(key, 0),
    bodyKey(key, 1),
  ])) as string[]
  if (latest !== expected || (entry.recoveryHead !== undefined && prior !== entry.recoveryHead))
    throw Error('Journey changed in another window')
  for (const value of [latest, prior]) {
    try {
      const frame = header(value)
      const body = frame.index === 0 ? a : b
      const j = restoreFrame(frame, body)
      const copies: (string | undefined)[] = []
      copies[frame.index] = body
      sessions.set(j.residents, {
        key,
        expected,
        recoveryHead: entry.recoveryHead,
        previous: value,
        index: frame.index,
        copies,
        last: j,
      })
      return { j, recovered: value !== latest }
    } catch {
      // Each of the two committed states can be read independently.
    }
  }
  throw Error('No readable Journey')
}
export async function exportEntry(entry: Entry) {
  if (entry.raw !== undefined) return entry.raw
  return encodeState((await openState(entry)).j)
}
export async function continueJourney(entry: Entry, signal?: AbortSignal) {
  if (entry.raw === undefined) return openState(entry)
  const j = await replayLegacy(entry.raw, signal, 'local')
  signal?.throwIfAborted()
  // Keep the original key for installed apps. Compare both old records in
  // the conversion transaction. An interrupted conversion leaves v17 intact.
  sessions.set(j.residents, { key: entry.key, expected: entry.expected, copies: [], legacy: entry })
  await storeJourney(entry.key, j)
  return { j, recovered: false }
}
function locationOf(j: Journey) {
  return j.place === 'dead'
    ? 'Journey Ended'
    : j.battle
      ? 'Combat'
      : j.dungeon
        ? j.dungeon.kiln
          ? 'Sunken Kiln'
          : 'Flooded Belfry'
        : j.place === 'town'
          ? 'Town'
          : 'Overworld'
}
// A movement optimization is permitted only when its exact parent committed.
// Every other write records the whole state, including a retry after failure.
export function storeJourney(key: string, j: Journey, moveFrom?: Journey) {
  return ordered(async () => {
    const prior = sessions.get(j.residents)
    const s: Session = prior?.key === key ? prior : { key, copies: [] }
    const index = s.index === 0 ? 1 : 0
    const reuse =
      moveFrom && s.last === moveFrom && s.index !== undefined ? s.copies[s.index] : undefined
    const raw = reuse ?? encodeState(j)
    // Verify a conversion before replacing any legacy record. A failed
    // conversion must leave the original available in Manage Saves.
    if (s.legacy || !s.previous) decodeState(raw)
    const frame: Frame = {
      version: stateVersion,
      identity: j.identity,
      index,
      time: s.legacy?.time ?? Date.now(),
      place: locationOf(j),
      revision: nonce(),
      body: reuse ? header(s.previous!).body : checksum(raw),
      movement: reuse ? location(j) : undefined,
    }
    const next = JSON.stringify({ ...frame, check: checksum(JSON.stringify(frame)) })
    const required: [string, unknown][] = [[key, next]]
    if (s.copies[index] !== raw) required.push([bodyKey(key, index), raw])
    if (s.legacy) required.push([oldHead(key), undefined], [oldCache(key), undefined])
    const other = index === 0 ? 1 : 0
    const changes: [string, unknown][] = [...required]
    if (s.previous) changes.push([priorKey(key), s.previous])
    else {
      // A new or converted Journey starts with two independent copies.
      const alternate = { ...frame, index: other }
      changes.push(
        [bodyKey(key, other), raw],
        [priorKey(key), JSON.stringify({ ...alternate, check: checksum(JSON.stringify(alternate)) })]
      )
    }
    const guard: [string, string | undefined] | undefined = s.legacy
      ? [oldHead(key), s.legacy.legacyHead]
      : s.recoveryHead !== undefined
        ? [priorKey(key), s.recoveryHead]
        : undefined
    let backup = true
    try {
      await commitRecords(key, s.expected, changes, guard)
    } catch (err) {
      if (!(err instanceof DOMException) || err.name !== 'QuotaExceededError') throw err
      // A failed retry still rolls back atomically, leaving the old save intact.
      await commitRecords(
        key,
        s.expected,
        [...required, [priorKey(key), undefined], [bodyKey(key, other), undefined]],
        guard
      )
      backup = false
    }
    s.copies[index] = raw
    if (!backup) s.copies[other] = undefined
    else if (!s.previous) s.copies[other] = raw
    sessions.set(j.residents, { key, expected: next, previous: next, index, last: j, copies: s.copies })
  })
}
export function download(raw: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
  a.download = 'MUTTS-Crawl-' + Date.now() + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
