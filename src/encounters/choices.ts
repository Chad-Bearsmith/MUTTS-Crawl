// A menu entry identifies an action. The fields below narrow its legal
// commands without constructing choices from labels or changing replay order.
import type { Option } from './decisions.ts'
import type { Run } from './run.ts'
import { roman } from './generate.ts'
import { tagText } from '../tagText.ts'
import { same } from './targets.ts'

export function groupCommands(options: Option[]) {
  const groups = new Map<string, Option[]>()
  options.forEach((o, i) => {
    const c = o.cmd
    let id: unknown[]
    switch (c.type) {
      case 'use':
        id = [c.id, c.name]
        break
      case 'move':
        id = [c.id, c.zone]
        break
      case 'reduceDisable':
        id = [c.id, c.skill]
        break
      case 'task':
        id = [c.id, c.name]
        break
      case 'summon':
      case 'compel':
        id = [c.id]
        break
      case 'release':
      case 'resolve':
        id = [c.index]
        break
      case 'activate':
      case 'transfer':
        id = []
        break
      default:
        id = [i]
    }
    const key = JSON.stringify([c.type, ...id])
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(o)
  })
  return [...groups.values()]
}
export function name(run: Run, id: string) {
  return run.cast[id]?.name ?? id
}
export function cost(run: Run, o: Option) {
  const c = o.cmd
  if ('payer' in c && c.payer)
    return (c.type === 'move' && c.payer === c.id ? '' : name(run, c.payer) + ' ') + '1 AP'
  if (c.type !== 'use') return 'Free'
  const ap = o.preview?.ap ?? 0
  if (!ap) return 'Free'
  const own = c.choice.ownAP ?? ap
  return [
    own ? (c.id === 'player' ? '' : name(run, c.id) + ' ') + own + ' AP' : '',
    ap > own ? name(run, 'player') + ' ' + (ap - own) + ' AP' : '',
  ]
    .filter(Boolean)
    .join(' + ')
}
export function plan({ cmd: c }: Option): Extract<Option['cmd'], { type: 'use' }>['choice'] | undefined {
  return c.type === 'use' || c.type === 'release' || c.type === 'resolve' ? c.choice : undefined
}
export function groupName(run: Run, o: Option) {
  const c = o.cmd
  const actor = 'id' in c && c.id !== 'player' ? name(run, c.id) + ' · ' : ''
  switch (c.type) {
    case 'activate':
      return 'Activated Boons'
    case 'transfer':
      return 'Give Equipment'
    case 'summon':
      return (c.zone === null ? 'Withdraw ' : 'Summon ') + name(run, c.id)
    case 'use':
      return actor + (o.skill?.displayName ?? c.name)
    case 'release':
    case 'resolve':
      return o.label.split(' · ').slice(0, 2).join(' · ')
    default:
      return actor + o.label
  }
}
export type Field = {
  label: string
  values: string[][]
  selected: string[]
  text: (id: string) => string
}
export type Picks = Record<string, string[]>
export function fields(run: Run, group: Option[], picks: Picks) {
  let options = group
  const shown: Field[] = []
  function narrow(label: string, get: (o: Option) => string[], text = (id: string) => id) {
    if (!options.length) return
    const values = [
      ...new Map(
        options.map((o) => {
          const ids = get(o)
          return [JSON.stringify(ids), ids]
        })
      ).values(),
    ]
    if (values.length < 2) return
    const selected = picks[label] ?? values[0]
    shown.push({ label, values, selected, text })
    options = options.filter((o) => same(get(o), selected))
  }
  function one(label: string, get: (o: Option) => string, text?: (id: string) => string) {
    narrow(label, (o) => [get(o)], text)
  }
  const first = group[0]
  const actor = (id: string) => name(run, id)
  if (first.cmd.type === 'transfer') {
    one('From', (o) => (o.cmd.type === 'transfer' ? o.cmd.from : ''), actor)
    one('Equipment', (o) => (o.cmd.type === 'transfer' ? o.cmd.name : ''))
    one('Give to', (o) => (o.cmd.type === 'transfer' ? o.cmd.to : ''), actor)
  } else if (plan(first)) {
    one('Timing', (o) => {
      const delay = plan(o)?.delayUntil
      return !delay ? 'Now' : delay.type === 'roundEnd' ? 'Round End' : 'Hold'
    })
    one('Choose targets', (o) => (plan(o)?.deferTargets ? 'Later' : 'Now'))
    narrow(
      'Zones',
      (o) => plan(o)?.zones?.map(String) ?? [],
      (v) => 'Zone ' + roman[Number(v)]
    )
    narrow('Targets', (o) => plan(o)?.targets ?? [], actor)
    one('Caster', (o) => (plan(o)?.includeSelf ? 'Include Self' : 'Exclude Self'))
    one('Interpose', (o) => (plan(o)?.interpose ? 'Yes' : 'No'))
    one('Damage', (o) => plan(o)?.damage ?? '')
    one(
      'Ignore',
      (o) => String(plan(o)?.omit?.[0] ?? ''),
      (v) => (v === '' ? 'None' : tagText(first.skill!.labels[Number(v)]))
    )
  }
  one(
    'Payment',
    (o) => {
      const c = o.cmd
      return c.type === 'use'
        ? JSON.stringify([!!c.choice.free, c.choice.ownAP, o.preview?.ap])
        : 'payer' in c
          ? (c.payer ?? '')
          : ''
    },
    (id) => {
      const o = group.find(({ cmd: c, preview }) =>
        c.type === 'use'
          ? JSON.stringify([!!c.choice.free, c.choice.ownAP, preview?.ap]) === id
          : 'payer' in c && c.payer === id
      )!
      return o.cmd.type === 'use' ? cost(run, o) : actor(id) + ' · 1 AP'
    }
  )
  return { shown, option: options[0] as Option | undefined }
}
