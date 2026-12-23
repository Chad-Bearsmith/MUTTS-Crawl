import { useState, type ReactNode } from 'react'
import { Modal } from '../Modal.tsx'
import { stepCombat } from '../rules/combat.ts'
import { nameOf } from '../rules/conditions.ts'
import { tagText } from '../tagText.ts'
import { member, type Option } from './decisions.ts'
import { cost, fields, groupName, name, plan, type Picks } from './choices.ts'
import { defaultSettings } from './configuration.ts'
import { roman } from './generate.ts'
import { picked, type PickIndex } from './removals.ts'
import type { Run } from './run.ts'
import { ChoiceInput, Radio, Selection } from './Selection.tsx'

type Props = {
  run: Run
  group: Option[]
  close: () => void
  send: (o: Option) => void
  commit: (o: Option, pick: PickIndex) => void
}
function Panel({
  title,
  close,
  children,
  summary,
  action,
  confirm,
  all,
}: {
  title: string
  close: () => void
  children: ReactNode
  summary: string
  action: string
  confirm?: () => void
  all?: ReactNode
}) {
  return (
    <Modal title={title} close={close}>
      <div className="choice-panel">
        <div className="choice-body">{children}</div>
        <div className="choice-footer">
          <div aria-live="polite">{summary}</div>
          {all}
          <button className="gold" disabled={!confirm} onClick={confirm}>
            {action}
          </button>
        </div>
      </div>
    </Modal>
  )
}
const toggle = (arr: number[], n: number) =>
  arr.includes(n) ? arr.filter((k) => k !== n) : [...arr, n].sort((a, b) => a - b)
function boon(run: Run, id: string, skill: string, label: string) {
  const condition = member(run.combat, id).conditions.find(
    (t) => t.origin === skill && nameOf(t) === label
  )
  return label + (condition?.magnitude ? ' ' + condition.magnitude : '')
}
function changes(run: Run, pick: PickIndex) {
  const { cmd } = picked(run.next.options, pick)
  const next = stepCombat(run.combat, cmd)
  const summary: string[] = []
  for (const u of next.state.field.filter((u) => u.allied && !u.removed)) {
    const was = member(run.combat, u.id)
    const spent = was.ap - u.ap
    if (spent > 0) summary.push(name(run, u.id) + ' ' + spent + ' AP')
    if (u.damage > was.damage) summary.push(u.damage - was.damage + ' Damage')
    if ((cmd.type === 'deploy' && u.id === 'player') || u.threshold !== was.threshold)
      summary.push(name(run, u.id) + ' ' + u.damage + ' / ' + u.threshold)
  }
  const id = cmd.type === 'activate' ? cmd.id : 'player'
  const skill =
    cmd.type === 'activate'
      ? cmd.name
      : cmd.type === 'summon'
        ? member(run.combat, cmd.id).body?.name
        : undefined
  if (skill) {
    const p = member(run.combat, id).catalog.find((i) => i.purchase.name === skill)?.purchase
    if (p && (cmd.type !== 'activate' || cmd.enable) && (cmd.type !== 'summon' || cmd.zone !== null))
      p.bindings.forEach((b, i) => {
        if (
          ['restriction.x-activation', 'independent.x-summon'].includes(b.id) &&
          typeof b.x === 'object' &&
          !['restriction.draining-n', 'restriction.exhausting-n'].includes(b.x.id)
        )
          summary.push(tagText(p.labels[i]))
      })
  }
  return summary.join(' · ')
}
function Placement({ run, group, commit, close }: Props) {
  const [index, choose] = useState(0)
  const option = group[index]
  const form = option.setup ?? { units: [] }
  const [settings, edit] = useState(() => defaultSettings(form))
  const { positions, unchecked } = settings
  const { cmd } = option
  if (cmd.type !== 'deploy' && cmd.type !== 'summon') return null
  const deploy = cmd.type === 'deploy'
  let position = 0,
    flag = 0
  const visible: number[] = []
  const rows = form.units.map(({ id, zones, initial }) => {
    const at = zones ? position++ : -1
    const here = zones ? zones[positions[at]] : cmd.zone
    const actor = name(run, id)
    const selections = Object.entries(initial).map(([skill, boons]) => {
      const flags = boons.map(() => flag++)
      if (here === null || !flags.length) return null
      visible.push(...flags)
      return (
        <fieldset className="selections" key={skill}>
          <legend>
            {actor} · {skill}
          </legend>
          <div className="selection-grid">
            {flags.map((i, j) => (
              <label key={i}>
                <ChoiceInput
                  type="checkbox"
                  checked={!unchecked.includes(i)}
                  onChange={() => edit({ ...settings, unchecked: toggle(unchecked, i) })}
                />
                {boon(run, id, skill, boons[j])}
              </label>
            ))}
          </div>
        </fieldset>
      )
    })
    return (
      <div key={id}>
        {zones && zones.length > 1 && (
          <Radio
            label={actor}
            ids={zones.map((_, k) => String(k))}
            text={(v) => (zones[+v] === null ? 'Withdrawn' : 'Zone ' + roman[zones[+v]!])}
            selected={String(positions[at])}
            change={(v) =>
              edit({ ...settings, positions: positions.map((n, i) => (i === at ? +v : n)) })
            }
          />
        )}
        {selections}
      </div>
    )
  })
  const n = visible.filter((i) => !unchecked.includes(i)).length
  const pick = option.setup
    ? { index: run.next.options.indexOf(option), settings }
    : run.next.options.indexOf(option)
  const clear = n === visible.length
  const label = deploy ? 'Deploy' : cmd.zone === null ? 'Withdraw' : 'Summon'
  const zone = cmd.zone ? 'Zone ' + roman[cmd.zone] : ''
  return (
    <Panel
      title={deploy ? 'Deployment · ' + zone : label + ' ' + name(run, cmd.id)}
      close={close}
      summary={[visible.length ? n + ' / ' + visible.length + ' Boons active' : zone, changes(run, pick)]
        .filter(Boolean)
        .join(' · ')}
      action={label}
      confirm={() => commit(option, pick)}
      all={
        visible.length > 1 && (
          <button
            onClick={() =>
              edit({
                ...settings,
                unchecked: [
                  ...unchecked.filter((i) => !visible.includes(i)),
                  ...(clear ? visible : []),
                ].sort((a, b) => a - b),
              })
            }
          >
            {clear ? 'Clear All' : 'Select All'}
          </button>
        )
      }
    >
      {!deploy && (
        <Radio
          label="Placement"
          ids={group.map((_, i) => String(i))}
          text={(v) => {
            const c = group[+v].cmd
            return c.type === 'summon' && c.zone ? 'Zone ' + roman[c.zone] : 'Withdraw'
          }}
          selected={String(index)}
          change={(v) => choose(+v)}
        />
      )}
      {rows}
    </Panel>
  )
}
function Activation({ run, group, commit, close }: Props) {
  // One payment applies to a single Skill and direction. Allow any subset
  // of its legal Boons, including subsets absent from the old menu.
  const actions = new Map<string, Option>()
  for (const o of group)
    if (o.cmd.type === 'activate') {
      const { id, name, enable } = o.cmd
      const key = JSON.stringify([id, name, enable])
      const prior = actions.get(key)?.cmd
      if (prior?.type !== 'activate' || o.cmd.boons.length > prior.boons.length) actions.set(key, o)
    }
  const entries = [...actions.values()]
  const [index, select] = useState(0)
  const [choices, setChoices] = useState<number[]>()
  const [payment, pay] = useState(0)
  const primary = entries[index].cmd
  const payments = group.filter(
    ({ cmd }) =>
      cmd.type === 'activate' &&
      primary.type === 'activate' &&
      cmd.id === primary.id &&
      cmd.name === primary.name &&
      cmd.enable === primary.enable &&
      cmd.boons.length === primary.boons.length
  )
  const option = payments[payment]
  const c = option.cmd
  if (c.type !== 'activate') return null
  const all = c.boons.map((_, i) => i)
  const boons = choices ?? (c.boons.length === 1 ? all : [])
  const pick = { index: run.next.options.indexOf(option), boons }
  const describe = (v: string) => {
    const cmd = entries[+v].cmd
    return cmd.type === 'activate'
      ? name(run, cmd.id) + ' · ' + (cmd.enable ? 'Enable ' : 'Disable ') + cmd.name
      : ''
  }
  const price = boons.length ? changes(run, pick) : ''
  return (
    <Panel
      title="Activated Boons"
      close={close}
      action={c.enable ? 'Enable' : 'Disable'}
      summary={boons.length ? boons.length + ' selected · ' + (price || 'Free') : 'Choose Boons'}
      confirm={boons.length ? () => commit(option, pick) : undefined}
      all={
        all.length > 1 && (
          <button onClick={() => setChoices(all.length === boons.length ? [] : all)}>
            {all.length === boons.length ? 'Clear All' : 'Select All'}
          </button>
        )
      }
    >
      <Radio
        label="Skill"
        ids={entries.map((_, i) => String(i))}
        text={describe}
        selected={String(index)}
        change={(v) => {
          select(+v)
          pay(0)
          setChoices(undefined)
        }}
      />
      <fieldset className="selections">
        <legend>{describe(String(index))}</legend>
        <div className="selection-grid">
          {c.boons.map((b, i) => (
            <label key={b}>
              <ChoiceInput
                type="checkbox"
                checked={boons.includes(i)}
                onChange={() => setChoices(toggle(boons, i))}
              />
              {boon(run, c.id, c.name, b)}
            </label>
          ))}
        </div>
      </fieldset>
      <Radio
        label="Payment"
        ids={payments.map((_, i) => String(i))}
        selected={String(payment)}
        change={(v) => pay(+v)}
        text={(v) => changes(run, run.next.options.indexOf(payments[+v]))}
      />
    </Panel>
  )
}
export function CommandPicker(props: Props) {
  const { run, group, close, send } = props
  const [picks, edit] = useState<Picks>({})
  const first = group[0]
  const kind = first.cmd.type
  if (kind === 'deploy' || kind === 'summon') return <Placement {...props} />
  if (kind === 'activate') return <Activation {...props} />
  const { shown, option } = fields(run, group, picks)
  const c = option?.cmd
  const selected = option && plan(option)
  const who = selected?.deferTargets
    ? 'Targets later'
    : (option?.preview?.parts.map((t) => t.id) ?? selected?.targets)
        ?.map((id) => name(run, id))
        .join(', ')
  const summary =
    c?.type === 'transfer' ? name(run, c.from) + ' → ' + name(run, c.to) + ' · ' + c.name : who
  const action = option?.removals
    ? 'Choose Conditions'
    : kind === 'transfer'
      ? 'Give'
      : kind === 'use'
        ? 'Use'
        : kind === 'move'
          ? 'Move'
          : kind === 'release'
            ? 'Release'
            : 'Confirm'
  return (
    <Panel
      title={groupName(run, first)}
      close={close}
      action={action}
      confirm={option ? () => send(option) : undefined}
      summary={
        !option
          ? 'Choose a valid selection'
          : [
              summary,
              option.preview
                ? 'Roll ' +
                  option.preview.total +
                  (option.preview.mode !== 'ordinary' ? ' · ' + option.preview.mode : '')
                : '',
              kind === 'release' || kind === 'resolve' ? '' : cost(run, option),
            ]
              .filter(Boolean)
              .join(' · ')
      }
    >
      {shown.map((field, i) => (
        <Selection
          key={field.label}
          field={field}
          change={(v) =>
            edit(
              Object.fromEntries([
                ...shown.slice(0, i).map((t) => [t.label, t.selected]),
                [field.label, v],
              ])
            )
          }
        />
      ))}
    </Panel>
  )
}
