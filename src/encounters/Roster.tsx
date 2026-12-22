import { targets as recipients } from '../rules/encounter.ts'
import { coverage, type SourceIcon } from './Source.tsx'
import { Label, Rail, StackedLabel } from '../journey/Art.tsx'
import type { EnemyPackage } from '../rules/creation.ts'
import type { Look } from './cast.ts'
import type { Run } from './run.ts'
import { roman } from './generate.ts'
import { Figure } from './Field.tsx'
import { choose, exact, type Aim } from './targets.ts'
import './roster.css'

export type Scout = { look: Look; tier: EnemyPackage }
function Row({
  look,
  enemy,
  stat,
  status,
}: {
  look: Look
  enemy: boolean
  stat: string
  status?: string
}) {
  return (
    <>
      <Figure look={look} enemy={enemy} />
      <span className="who">
        <StackedLabel max={77} big>
          {look.name}
        </StackedLabel>
        <span>{stat}</span>
        {status && <em>{status}</em>}
      </span>
    </>
  )
}
export function Approach({
  entries,
  pay,
  fight,
  back,
}: {
  entries: Scout[]
  pay: number
  fight: () => void
  back: () => void
}) {
  return (
    <Rail heading={entries.length + ' Enemies'}>
      <div className="rollcall scout-list">
        <div className="people">
          {entries.map(({ look, tier }, i) => (
            <div key={i} className="target-row">
              <Row look={look} enemy stat={tier} />
            </div>
          ))}
        </div>
        <button className="gold" aria-label="Fight" onClick={fight}>
          Fight · +{pay}¤
        </button>
        <button onClick={back}>Back</button>
      </div>
    </Rail>
  )
}
export type Picker = { ids: string[]; zone?: number; page: number }
export function TargetPicker({
  run,
  sourceIcon,
  sets,
  picker,
  setPicker,
  area,
  caster,
  skill,
  take,
  select,
  back,
}: {
  run: Run
  sourceIcon: SourceIcon
  sets: Aim[]
  picker: Picker
  setPicker: (p: Picker) => void
  area: boolean
  caster: string
  skill: string
  take: (id: string) => void
  select: () => void
  back: () => void
}) {
  const { ids, zone, page } = picker
  const units = recipients(run.combat.state).filter(
    (u) =>
      !u.removed &&
      (!u.environmentalZones || sets.some((s) => s.ids.includes(u.id))) &&
      (zone === undefined || (u.environmentalZones ?? [u.zone]).includes(zone))
  )
  const start = page * 4
  const max = Math.max(0, ...sets.map((s) => s.ids.length))
  return (
    <div className="rollcall">
      <div className="rheading">
        <span>{zone ? 'Zone ' + roman[zone] : 'Targets'}</span>
        <span>{area ? 'Area · ' + ids.length : ids.length + ' / ' + max}</span>
      </div>
      <div className="people">
        {units.slice(start, start + 4).map((u) => {
          const selected = ids.includes(u.id)
          const canPick = sets.some((s) => s.ids.includes(u.id))
          const blocked = !canPick
            ? u.defeated
              ? 'Defeated'
              : sets.length
                ? 'Out of Range'
                : 'Unavailable'
            : !selected && choose(sets, ids, u.id, area, caster) === ids
              ? ids.length >= max
                ? 'Limit Reached'
                : 'Other Zone'
              : ''
          return (
            <button
              key={u.id}
              className="target-row"
              disabled={!!blocked}
              aria-pressed={selected}
              onClick={() => take(u.id)}
            >
              {u.environmentalZones ? (
                <>
                  <span className="source-slot">{sourceIcon(u.id)}</span>
                  <span className="who">
                    <StackedLabel big max={77}>
                      {u.id}
                    </StackedLabel>
                    <span>{coverage(u.environmentalZones)}</span>
                    <em>{blocked || (selected ? 'Selected' : 'Interactable')}</em>
                  </span>
                </>
              ) : (
                <Row
                  enemy={!u.allied}
                  look={run.cast[u.id]}
                  stat={'Zone ' + roman[u.zone] + '   ' + u.damage + ' / ' + u.threshold}
                  status={
                    blocked ||
                    (area && u.id === caster
                      ? selected
                        ? 'Self included'
                        : 'Include Self'
                      : selected
                        ? 'Selected'
                        : 'Available')
                  }
                />
              )}
            </button>
          )
        })}
      </div>
      <div className="pages">
        {units.length > 4 && (
          <button disabled={!page} onClick={() => setPicker({ ...picker, page: page - 1 })}>
            ◂ Prev
          </button>
        )}
        {zone ? (
          <button onClick={() => setPicker({ ids, page: 0 })}>All Zones</button>
        ) : units.length <= 4 ? (
          <Label max={116}>{skill}</Label>
        ) : (
          <span>
            {page + 1} / {Math.ceil(units.length / 4)}
          </span>
        )}
        {units.length > 4 && (
          <button
            disabled={start + 4 >= units.length}
            onClick={() => setPicker({ ...picker, page: page + 1 })}
          >
            Next ▸
          </button>
        )}
      </div>
      <div className="pair">
        <button onClick={back}>Back</button>
        <button className="gold" disabled={!exact(sets, ids)} onClick={select}>
          Select
        </button>
      </div>
    </div>
  )
}
