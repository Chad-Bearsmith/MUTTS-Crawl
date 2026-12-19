import { keysWithPrefix, readSlot, writeSlot, eraseSlot } from '../storage.ts'
import { encode, restore, slot, type Journey, models } from './journey.ts'

const prefix = slot + '/'
export const newKey = () => prefix + Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
export const forget = (key: string) => eraseSlot(key)
export type Entry = {
  key: string
  name: string
  model?: string
  time: number
  place: string
  raw: string
}
export function parseSave(raw: string) {
  const j = restore(raw)
  if (j.history.some((a) => a.type === 'explore' && a.native !== true))
    throw Error('Expected native travel')
  return j
}
export async function library(manage = false) {
  // Earlier decision indexes cannot be replayed. Keep their original files
  // accessible for export and deletion only, outside Continue.
  const keys = await keysWithPrefix(manage ? 'journey-v' : prefix)
  return (
    await Promise.all(
      keys.map(async (key) => {
        const data = (await readSlot(key)) ?? ''
        try {
          const { time, place, raw } = JSON.parse(data)
          const { identity, version } = JSON.parse(raw)
          if (
            (version === slot || (manage && key.startsWith(version + '/'))) &&
            models.includes(identity.model) &&
            typeof identity.name === 'string' &&
            typeof place === 'string' &&
            Number.isFinite(time)
          )
            return {
              key,
              time,
              place: version === slot ? place : 'Earlier Playtest · Export Only',
              name: identity.name,
              model: identity.model,
              raw,
            } as Entry
        } catch {
          /* Preserve even a damaged record for export or deletion. */
        }
        return { key, time: 0, place: 'Unavailable', name: 'Unreadable Save', raw: data } as Entry
      })
    )
  ).sort((a, b) => b.time - a.time)
}
export function storeJourney(key: string, j: Journey) {
  const place =
    j.place === 'dead'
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
  return writeSlot(key, JSON.stringify({ time: Date.now(), place, raw: encode(j) }))
}
export function download(raw: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
  a.download = 'MUTTS-Crawl-' + Date.now() + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
