import type { Look } from '../../src/encounters/cast.ts'
import type { Entry, EffectResult } from '../../src/encounters/journal.ts'
import type { Purchase } from '../../src/rules/construction.ts'
export type Actor = {
  id: string
  allied: boolean
  ap: number
  zone: number
  removed: boolean
  defeated: boolean
  damage: number
  threshold: number
  effects: [string, string, number][]
}
export type FrameData = { time: { round: number; active: string }; field: Actor[]; log: number[] }
export type Result = { event: number; frame: number }
export type Command = {
  type: string
  label: string
  name?: string
  ids: string[]
  zone?: number
  ap?: number
  total?: number
  results: Result[]
  next: number
}
export type Decision = {
  screen: string
  frame: number
  options: Command[]
  source?: string
  roll?: number
  action?: string
  forecast?: EffectResult[]
}
export type Scene = {
  title: string
  theme: string
  cast: Record<string, Look>
  tiers: Record<string, string>
  skills: Purchase[]
  order: string[]
  nodes: Decision[]
  frames: FrameData[]
  events: Entry[]
  payout: { wealth: number; bonus: string; tier: string }
}
export type Approach = { url: string; x: number; y: number }
