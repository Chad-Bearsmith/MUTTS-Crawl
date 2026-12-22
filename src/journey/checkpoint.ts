// Read-only support for the local Review 44 replay prototype. Public
// 0.8.27 saves have a single raw field and never need this merge.
import { type Act, movementCount, readReplay } from './journey.ts'
type Movement = Extract<Act, { type: 'walk' | 'stride' | 'wait' }>
type Frame = {
  revision: string
  time: number
  place: string
}
export type Base = Frame & { raw: string }
export type Head = Frame & {
  base: string
  tail: Act[]
  extra?: Movement
  unread?: number
}
const moving = (a: Act): a is Movement => a.type === 'walk' || a.type === 'stride' || a.type === 'wait'

// Compose the latest portable file without ever reading a snapshot.
export function assemble(base: Base, head: Head | undefined) {
  if (!head || base.revision === head.revision) return base.raw
  if (head.base !== base.revision || !Array.isArray(head.tail)) throw Error('Mismatched save parts')
  const { data } = readReplay(base.raw, 'local')
  const actions: Act[] = data.history
  const n = actions.length
  if (head.extra) {
    const a = actions[n - 1],
      b = head.extra
    if (
      !a ||
      !moving(a) ||
      a.type !== b.type ||
      ('dir' in a && (!('dir' in b) || a.dir !== b.dir)) ||
      !Number.isSafeInteger(b.count) ||
      (b.count ?? 0) <= 0
    )
      throw Error('Invalid saved movement')
    a.count = (a.count ?? 1) + b.count!
    movementCount([a])
  }
  if (head.tail.length) {
    data.rules41From ??= n
    data.economyFrom ??= n
  }
  const { version, generator, seed, choice, identity, rules41From, economyFrom, equipmentFrom } = data
  return JSON.stringify({
    version,
    unread: head.unread,
    generator,
    seed,
    choice,
    identity,
    rules41From,
    economyFrom,
    equipmentFrom,
    scalingFrom: data.scalingFrom,
    history: actions.concat(head.tail),
  })
}
