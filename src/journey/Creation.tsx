import { useEffect, useMemo, useRef, useState } from 'react'
import { choices, type Choice } from '../generation.ts'
import { importBytes } from './direct.ts'
import { journey, models, type Journey } from './journey.ts'
import type { Purchase } from '../rules/construction.ts'
import { Modal } from '../Modal.tsx'
import { Skill } from '../encounters/Info.tsx'
import { Header, Person, Label, Rail, StackedLabel } from './Art.tsx'
import {
  library,
  importJourney,
  exportEntry,
  download,
  forget,
  continueJourney,
  type Entry,
} from './saves.ts'

const rand = () => crypto.getRandomValues(new Uint32Array(1))[0]
export function Inspect({ p, close, j }: { p: Purchase; close: () => void; j: Journey }) {
  const independent = j.party.build.independent.find((i) => i.ownerSkill === p.name)
  return (
    <Modal title={p.displayName ?? p.name} close={close}>
      <Skill p={p} />
      {independent && (
        <>
          <h3>Independent Skills</h3>
          {[...independent.skills, ...independent.flaws].map((x) => (
            <Skill key={x.name} p={x} />
          ))}
        </>
      )}
    </Modal>
  )
}
export function Draft({ start, cancel }: { start: (j: Journey) => void; cancel: () => void }) {
  const [seed, reroll] = useState(rand)
  const [name, type] = useState('Rowan'),
    [model, select] = useState(0),
    [page, to] = useState(0)
  const [step, go] = useState(0),
    [pick, choose] = useState<Choice>(0)
  const [detail, show] = useState<{ j: Journey; p: Purchase }>()
  const builds = useMemo(() => choices.map((i) => journey(seed, i)), [seed])
  const selected = builds[pick]
  function skill(j: Journey, p: Purchase) {
    return (
      <button key={p.name} aria-label={p.name} onClick={() => show({ p, j })}>
        <StackedLabel max={step === 2 ? 94 : 129}>{p.name}</StackedLabel>
      </button>
    )
  }
  function universal(j: Journey) {
    return (
      <>
        <div className="caption">
          <Label>Universal Skills</Label>
        </div>
        <div className="universal">
          {j.party.build.universal.map((p) => (
            <button key={p.name} onClick={() => show({ p, j })}>
              <Label>{p.name}</Label>
              <b>
                <Label big>{String(p.total)}</Label>
              </b>
            </button>
          ))}
        </div>
      </>
    )
  }
  const back = (
    <button onClick={() => (step ? go(step - 1) : cancel())}>
      <Label>Back</Label>
    </button>
  )
  return (
    <main className="draft">
      {!step ? (
        <>
          <section className="gallery leather">
            <h2>
              {back}
              <Label big>Choose a Character</Label>
            </h2>
            <div className="models">
              {models.slice(page * 8, page * 8 + 8).map((id, i) => (
                <button
                  key={id}
                  aria-label={'Character ' + (page * 8 + i + 1)}
                  aria-pressed={model === page * 8 + i}
                  onClick={() => select(page * 8 + i)}
                >
                  <Person id={id} x={74} y={136} />
                </button>
              ))}
            </div>
            <footer>
              <button aria-label="Previous Page" onClick={() => to((page + 8) % 9)}>
                ◀
              </button>
              <Label>{'Page ' + (page + 1) + ' / 9'}</Label>
              <button aria-label="Next Page" onClick={() => to((page + 1) % 9)}>
                ▶
              </button>
            </footer>
          </section>
          <Rail heading="New Journey">
            <div className="sample">
              <Person id={models[model]} x={120} y={216} />
            </div>
            <label className="naming">
              <Label>Name</Label>
              <input
                aria-label="Name"
                value={name}
                maxLength={20}
                onFocus={(e) => e.target.select()}
                onChange={(e) => type(e.target.value)}
              />
            </label>
            <button
              onClick={() => {
                const i = rand() % models.length
                select(i)
                to(Math.floor(i / 8))
              }}
            >
              <Label>Random Model</Label>
            </button>
            <button className="gold" disabled={!name.trim()} onClick={() => go(1)}>
              <Label big>Rolled Builds</Label>
            </button>
          </Rail>
        </>
      ) : step === 1 ? (
        <section className="rolls leather">
          <h2>
            {back}
            <Label big>Rolled Builds</Label>
            <button onClick={() => reroll(rand())}>
              <Label>Reroll</Label>
            </button>
          </h2>
          <div>
            {builds.map((j, i) => (
              <section key={i} className="leather">
                <h2>
                  <Label big>{'Build ' + (i + 1)}</Label>
                </h2>
                {universal(j)}
                {j.party.build.skills.map((p) => skill(j, p))}
                <button
                  className="gold"
                  onClick={() => {
                    choose(choices[i])
                    go(2)
                  }}
                >
                  <Label big>Choose Build</Label>
                </button>
              </section>
            ))}
          </div>
        </section>
      ) : (
        <>
          <section className="scene preview">
            <Person id={models[model]} x={340} y={224} />
            <section className="starter leather">
              <div className="caption">
                <Label>Starting Skills</Label>
              </div>
              {selected.party.build.skills.map((p) => skill(selected, p))}
            </section>
          </section>
          <Rail heading="New Journey">
            <Header j={{ ...selected, identity: { name: name.trim(), model: models[model] } }} />
            {universal(selected)}
            <button
              className="gold"
              onClick={() => start(journey(seed, pick, { name: name.trim(), model: models[model] }))}
            >
              <Label big>Begin Journey</Label>
            </button>
            {back}
          </Rail>
        </>
      )}
      {detail && <Inspect {...detail} close={() => show(undefined)} />}
    </main>
  )
}
export function Saves({
  manage,
  resume,
}: {
  manage: boolean
  resume: (j: Journey, key: string, recovered: boolean) => void
}) {
  const [entries, list] = useState<Entry[]>(),
    [error, fail] = useState(''),
    [revision, refresh] = useState(0),
    [busy, setBusy] = useState(false)
  const work = useRef<AbortController | undefined>(undefined)
  useEffect(() => () => work.current?.abort(), [])
  async function run(operation: (signal: AbortSignal) => Promise<void>, message: string) {
    if (work.current) return
    const controller = new AbortController()
    work.current = controller
    setBusy(true)
    fail('')
    try {
      await operation(controller.signal)
    } catch {
      if (!controller.signal.aborted) fail(message)
    } finally {
      work.current = undefined
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  useEffect(() => {
    let ok = true
    library(manage)
      .then((records) => {
        if (ok) list(records)
      })
      .catch(() => {
        if (ok) fail('Unable to read saves on this device.')
      })
    return () => {
      ok = false
    }
  }, [revision, manage])
  return (
    <>
      {manage && (
        <label className="file">
          Import Journey
          <input
            type="file"
            disabled={busy}
            accept=".json,application/json"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              await run(async (signal) => {
                if (f.size > importBytes) throw Error()
                await importJourney(await f.text(), signal)
                refresh((n) => n + 1)
              }, 'Could not import this Journey. Existing saves are unchanged.')
            }}
          />
        </label>
      )}
      {busy && <p role="status">{manage ? 'Importing…' : 'Opening Journey…'}</p>}
      {error && <p role="alert">{error}</p>}
      <div className="scroll saves">
        {entries?.length === 0 && <p>No Journeys Saved</p>}
        {entries?.map((item) => {
          const note = (
            <>
              <strong>{item.name}</strong>
              <small>{item.place}</small>
              {!!item.time && <small>{new Date(item.time).toLocaleString()}</small>}
            </>
          )
          return manage ? (
            <section key={item.key}>
              {note}
              <div className="pair">
                <button
                  disabled={busy}
                  onClick={async () => {
                    try {
                      download(await exportEntry(item))
                    } catch {
                      fail('Could not export this save.')
                    }
                  }}
                >
                  Export
                </button>
                <button
                  onClick={async () => {
                    if (confirm('Permanently delete ' + item.name + '?'))
                      try {
                        await forget(item)
                        refresh((n) => n + 1)
                      } catch {
                        fail('Could not delete this save.')
                      }
                  }}
                >
                  Delete
                </button>
              </div>
            </section>
          ) : (
            <button
              key={item.key}
              disabled={busy || !item.model}
              onClick={() =>
                run(async (signal) => {
                  const { j, recovered } = await continueJourney(item, signal)
                  if (!signal.aborted) resume(j, item.key, recovered)
                }, 'Could not open this Journey. Manage Saves can export a copy.')
              }
            >
              {note}
            </button>
          )
        })}
      </div>
    </>
  )
}
