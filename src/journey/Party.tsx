import { equipment } from '../rules/equipment.ts'
import { useState } from 'react'
import { type Journey } from './journey.ts'
import { modelOf } from '../encounters/cast.ts'
import { Header, Label, Rail, Stage, Person } from './Art.tsx'
import { Inspect } from './Creation.tsx'
import { inventory, resale, same } from './goods.ts'
import type { Purchase } from '../rules/construction.ts'
export function PartyView({ j, close }: { j: Journey; close: () => void }) {
  const [index, select] = useState(0),
    [tab, choose] = useState('Skills'),
    [page, next] = useState(0),
    [detail, inspect] = useState<Purchase>()
  const s = j.party,
    u = s.field[index],
    name = u.body?.name
  const own = inventory(s).filter((i) => i.ref.independent === name)
  const purchases = own.map((i) => i.p)
  const groups: Record<string, Purchase[]> = {
    Skills: purchases.filter((p) => !['Universal', 'Flaw'].includes(p.fn) && !equipment(p)),
    Equipment: purchases.filter(equipment),
    Flaws: name
      ? (s.build.independent.find((i) => i.ownerSkill === name)?.flaws ?? [])
      : purchases.filter((p) => p.fn === 'Flaw'),
  }
  const list = groups[tab],
    pages = Math.max(1, Math.ceil(list.length / 6)),
    start = 4 * Math.floor(index / 4)
  const members = s.field.slice(start, start + 4)
  const click = (i: number) => {
    select(i)
    next(0)
  }
  return (
    <main className="company">
      <Stage j={j} page="Party">
        {members.map((m, i) => (
          <Person
            key={m.id}
            id={modelOf(j.looks[m.id])}
            x={Math.round(((i + 0.5) * 680) / members.length)}
            y={195}
          />
        ))}
        <div className="members leather">
          {members.map((m, i) => (
            <button key={m.id} onClick={() => click(start + i)} aria-pressed={m === u}>
              <Label max={70} big>
                {j.looks[m.id].name}
              </Label>
              <small>{m.defeated ? 'Defeated' : m.damage + ' / ' + m.threshold}</small>
            </button>
          ))}
        </div>
        <section className="collection leather">
          <h2>
            {s.field.length > 4 && (
              <button onClick={() => click((start + 4) % s.field.length)}>Party</button>
            )}
            <Label big>{tab + '  ' + (page + 1) + ' / ' + pages}</Label>
            {pages > 1 && <button onClick={() => next((page + 1) % pages)}>Next</button>}
          </h2>
          {!list.length && <p>No {tab}</p>}
          {list.slice(page * 6, page * 6 + 6).map((p) => {
            const ref = own.find((i) => i.p === p)?.ref
            const remaining =
              ref && p.labels.includes('Transferable') ? resale(s, ref).remaining : undefined
            return (
              <button key={p.name} onClick={() => inspect(p)}>
                <Label max={145} big>
                  {p.displayName ?? p.name}
                </Label>
                <small>
                  [{p.fn}]{' '}
                  {ref && s.marks.some((m) => same(m, ref))
                    ? 'Marked'
                    : remaining !== undefined
                      ? remaining + ' Uses'
                      : p.total !== undefined
                        ? 'Skill Total ' + p.total
                        : p.fn === 'Flaw'
                          ? p.points + ' FP'
                          : 'Magnitude ' + p.magnitude}
                </small>
              </button>
            )
          })}
        </section>
      </Stage>
      <Rail heading="Party">
        <Header j={j} />
        <div className="caption">
          <Label>Universal Skills</Label>
        </div>
        <div className="universal">
          {s.build.universal.map((p) => (
            <button key={p.name} onClick={() => inspect(p)}>
              <Label>{p.name}</Label>
              <b>
                <Label big>{String(p.total)}</Label>
              </b>
            </button>
          ))}
        </div>
        {Object.entries(groups).map(([key, items]) => (
          <button
            key={key}
            aria-pressed={tab === key}
            onClick={() => {
              choose(key)
              next(0)
            }}
          >
            <Label>{key + '   ' + items.length}</Label>
          </button>
        ))}
        <button onClick={close}>
          <Label>Back</Label>
        </button>
      </Rail>
      {detail && <Inspect j={j} p={detail} close={() => inspect(undefined)} />}
    </main>
  )
}
