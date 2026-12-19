import type { Journey } from './journey/journey.ts'

type Loop =
  'Bellwater' | 'Overworld' | 'Flooded-Belfry' | 'Sunken-Kiln' | 'Combat' | 'Warden-of-the-Deep'
type Intro = 'Victory' | 'Dungeon-Clear' | 'To-Arms'
type Cue = 'Selection' | 'Confirm' | 'Back' | 'Impact' | 'Defend' | 'Recovery'
const recordings = import.meta.glob(
  [
    '../docs/visual/approved/music-10{a,b,c}-v1/Music/*.wav',
    '../docs/visual/approved/pulse-10a-v2/Effects/B/*.wav',
  ],
  { eager: true, query: '?url&no-inline', import: 'default' }
) as Record<string, string>
const files = new Map(
  Object.entries(recordings).map(([key, url]) => [key.split('/').pop()!.slice(3, -4), url])
)
let ctx: AudioContext | undefined
const decoded = new Map<string, Promise<AudioBuffer>>()
let playing: AudioBufferSourceNode[] = []
let current: Loop | undefined,
  revision = 0
export function unlock() {
  if (!window.AudioContext || document.hidden) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
  } catch {
    /* Sound is optional. */
  }
}
export function pauseAudio() {
  void ctx?.suspend().catch(() => {})
}
async function track(name: Loop | Intro | Cue) {
  if (!decoded.has(name)) {
    const a = ctx!
    decoded.set(
      name,
      fetch(files.get(name)!)
        .then((res) => {
          if (!res.ok) throw Error(name)
          return res.arrayBuffer()
        })
        .then((b) => a.decodeAudioData(b))
        .catch((e) => {
          decoded.delete(name)
          throw e
        })
    )
  }
  return decoded.get(name)!
}
function start(b: AudioBuffer, when: number, loop: boolean, level: number) {
  const node = ctx!.createBufferSource(),
    volume = ctx!.createGain()
  node.loop = loop
  node.buffer = b
  volume.gain.value = level
  node.connect(volume).connect(ctx!.destination)
  node.start(when)
  return node
}
export function pulse(name: Cue) {
  if (ctx)
    void track(name)
      .then((b) => start(b, ctx!.currentTime, false, 0.52))
      .catch(() => {})
}
export function scene(j?: Journey): Loop | undefined {
  if (!j || j.place === 'dead') return
  if (j.battle) {
    if (['won', 'dead', 'survived'].includes(j.battle.combat.stage)) return
    return j.battle.contract.kind === 'Boss' ? 'Warden-of-the-Deep' : 'Combat'
  }
  return j.dungeon
    ? j.dungeon.kiln
      ? 'Sunken-Kiln'
      : 'Flooded-Belfry'
    : j.place === 'world'
      ? 'Overworld'
      : 'Bellwater'
}
export function transition(before: Journey | undefined, j?: Journey): Intro | undefined {
  if (!before || !j) return
  if (!before.dungeon?.complete && j.dungeon?.complete) return 'Dungeon-Clear'
  if (!before.battle && j.battle) return 'To-Arms'
  if (before.battle?.combat.stage !== 'won' && j.battle?.combat.stage === 'won') return 'Victory'
}
// Keep an ending cue intact across a prompt dismissal or the Town Lift.
// The new loop can decode while it waits. Muting or quitting cancels both.
let ending: AudioBufferSourceNode | undefined
let after = 0
export function silence() {
  ++revision
  current = undefined
  for (const node of playing) node.stop()
  playing = []
  ending?.stop()
  ending = undefined
  after = 0
  decoded.clear()
}
export async function music(loop?: Loop, intro?: Intro) {
  if (!ctx || (current === loop && !intro)) return
  current = loop
  const request = ++revision
  for (const node of playing) node.stop()
  playing = []
  if (intro) {
    ending?.stop()
    ending = undefined
    after = 0
  }
  for (const key of decoded.keys())
    if (
      key !== loop &&
      key !== intro &&
      !['Selection', 'Confirm', 'Back', 'Defend', 'Impact', 'Recovery'].includes(key)
    )
      decoded.delete(key)
  try {
    const [lead, main] = await Promise.all([intro && track(intro), loop && track(loop)])
    if (request !== revision) return
    const now = ctx.currentTime
    if (lead) {
      const node = start(lead, now, false, 0.44)
      if (intro === 'To-Arms') playing.push(node)
      else {
        ending = node
        after = now + lead.duration
        node.onended = () => {
          if (ending === node) ending = undefined
        }
      }
    }
    if (main)
      playing.push(start(main, Math.max(after, now + (intro === 'To-Arms' ? 1.125 : 0)), true, 0.44))
  } catch {
    if (request === revision) current = undefined
  }
}
