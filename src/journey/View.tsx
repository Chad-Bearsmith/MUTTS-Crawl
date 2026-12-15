import { WorldMap } from '../world/World.tsx'
import { townName } from '../world/region.ts'
import { Field } from '../dungeon/Field.tsx'
import { Records, useJournal } from '../dungeon/Journal.tsx'
import { Downtime } from '../dungeon/Downtime.tsx'
import { useEffect, useMemo, useState, useRef } from 'react'
import { Modal } from '../Modal.tsx'
import { choices, type Choice } from '../generation.ts'
import { readSlot, writeSlot } from '../storage.ts'
import { chime, unlock } from '../sound.ts'
import { Encounters, type Props } from '../encounters/Encounters.tsx'
import { Figure } from '../encounters/Field.tsx'
import { journey, advance, restore, encode, slot, type Journey, type Act } from './journey.ts'
import { Rest, Training, Improve, Fusion, Market, Flaws, Sheet, Prize, Evolve } from './Services.tsx'
import './journey.css'

const rand = () => crypto.getRandomValues(new Uint32Array(1))[0]
function Draft({ launch }: { launch: (j: Journey) => void }) {
  const [seed, set] = useState(rand)
  const [choice, select] = useState<Choice>(0)
  const j = useMemo(() => journey(seed, choice), [seed, choice])
  return (
    <div className="planning">
      <button onClick={() => set(rand())}>Reroll Builds</button>
      <div className="contracts">
        {choices.map((i) => (
          <button key={i} aria-pressed={i === choice} onClick={() => select(i)}>
            Build {i + 1}
          </button>
        ))}
      </div>
      <button className="gold" onClick={() => launch(j)}>
        Start Journey
      </button>
      <h3>Starting Skills · 600 BP + 100 Universal BP</h3>
      <Sheet s={j.party} name={j.identity.name} />
    </div>
  )
}
const panels = {
  Rest,
  Training,
  Downtime,
  Market: Market,
  Fusion: Fusion,
  Flaws: Flaws,
  Rewards: Prize,
  Evolution: Evolve,
  Improvement: Improve,
}
type Panel = keyof typeof panels | 'New Journey' | 'Journey Menu' | 'Party' | 'Discoveries'
function pendingPanel(j?: Journey): Panel | undefined {
  if (j?.camp) return 'Downtime'
  if (j?.training) return 'Training'
  if (j?.evolution) return 'Evolution'
  if (j?.offer) return 'Rewards'
  if (j?.party.pending || j?.party.phase === 'improve') return 'Improvement'
}
export function JourneyView(props: Omit<Props, 'link'>) {
  const [revision, replace] = useState(0)
  const [loaded, ready] = useState(false)
  const [j, set] = useState<Journey>()
  // Keyboard, touch and roaming commands can land in the same React batch.
  const current = useRef(j)
  current.current = j
  const journal = useJournal(j)
  const [saved, record] = useState<Journey>()
  const [warning, warn] = useState('')
  const [modal, open] = useState<Panel>()
  useEffect(() => {
    if (loaded) return
    let active = true
    readSlot(slot)
      .then((data) => {
        if (active && data) {
          const state = restore(data)
          record(state)
          set(state)
        }
      })
      .catch(() => {
        if (active) warn('Could not load this Journey. Import a save or start again.')
      })
      .finally(() => {
        if (active) ready(true)
      })
    return () => {
      active = false
    }
  }, [loaded])
  useEffect(() => {
    if (!j || saved === j) return
    let active = true
    writeSlot(slot, encode(j))
      .then(() => {
        if (active) record(j)
      })
      .catch(() => {
        if (active) warn('Unable to save. Export this Journey.')
      })
    return () => {
      active = false
    }
  }, [j, saved])
  if (!loaded) return <main />
  function launch(state: Journey) {
    if (j && j.place !== 'dead' && !confirm('Replace your current Journey?')) return
    warn('')
    replace((n) => n + 1)
    set(state)
    open(undefined)
  }
  function send(a: Act) {
    try {
      const next = advance(current.current!, a)
      current.current = next
      if (props.audio && a.type !== 'stride' && a.type !== 'walk' && a.type !== 'wait')
        chime(a.type === 'finish' || a.type === 'evolve' ? [392, 494, 587, 784] : [494, 659])
      set(next)
      open(pendingPanel(next))
    } catch (e) {
      alert((e as Error).message)
    }
  }
  const tools = (
    <>
      {warning && <p role="alert">{warning}</p>}
      {j && (
        <button
          onClick={() => {
            const a = document.createElement('a')
            a.href = URL.createObjectURL(new Blob([encode(j)], { type: 'application/json' }))
            a.download = 'journey.json'
            a.click()
            setTimeout(() => URL.revokeObjectURL(a.href), 2000)
          }}
        >
          Export Journey
        </button>
      )}
      <label className="file">
        Import Journey
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            try {
              if (file.size > 8000000) throw Error()
              launch(restore(await file.text()))
            } catch {
              alert('Invalid Journey. Your save is unchanged.')
            }
          }}
        />
      </label>
    </>
  )
  if (j?.battle)
    return (
      <Encounters
        {...props}
        key={revision}
        link={{
          run: j.battle,
          earnings: j.earnings,
          saved: saved === j,
          tools,
          change: (battle) =>
            set({
              ...j,
              battle,
              history: [...j.history, { type: 'pick', index: battle.picks.at(-1)! }],
            }),
          finish: () => send({ type: 'finish' }),
        }}
      />
    )
  const pending = pendingPanel(j)
  const exploring = j?.place === 'world'
  const dead = j?.place === 'dead'
  const Content = modal && modal in panels ? panels[modal as keyof typeof panels] : undefined
  function action(panel: Panel, title: string = panel, gold = false, disabled = false) {
    return (
      <button className={gold ? 'gold' : ''} disabled={disabled} onClick={() => open(panel)}>
        {title}
      </button>
    )
  }
  return (
    <main
      className={exploring || j?.place === 'belfry' ? 'journey vault' : 'journey'}
      onPointerDown={() => {
        if (props.audio) unlock()
      }}
      onKeyDown={() => {
        if (props.audio) unlock()
      }}
    >
      {exploring && j ? (
        <WorldMap
          j={j}
          send={send}
          saved={saved === j}
          paused={!!pending || !!modal}
          resume={pending ? { title: pending, open: () => open(pending) } : undefined}
          open={open}
        />
      ) : j?.place === 'belfry' && j.dungeon ? (
        <Field
          j={j}
          send={send}
          menu={() => open('Journey Menu')}
          party={() => open('Party')}
          downtime={() => open('Downtime')}
          paused={!!modal || !!pending}
          resume={pending ? { title: pending, open: () => open(pending) } : undefined}
          saved={saved === j}
        />
      ) : (
        <>
          <div className={'town' + (j?.world.town ? ' hills' : '')}>
            <div className="place">
              <span>{j ? townName(j.seed, j.world.town) : 'Bellwater'}</span>
              <small>
                {j
                  ? j.wins + (j.wins === 1 ? ' Victory · ' : ' Victories · ') + j.party.wealth + '¤'
                  : 'MUTTS Crawl'}
              </small>
            </div>
            <div className="procession">
              {j?.party.field.map((u) => (
                <Figure key={u.id} look={j.looks[u.id]} face={false} />
              ))}
            </div>
            <div className="dispatch" role="status">
              {warning || j?.message || 'Choose a build and set out from Bellwater.'}
            </div>
          </div>
          <aside aria-label="Journey Controls">
            <div className="top">
              <button onClick={() => open('Journey Menu')}>Journey</button>
              {j && <i className="saved" title={saved === j ? 'Saved Locally' : 'Saving Journey'} />}
              <button aria-label="Menu" onClick={() => open('Journey Menu')}>
                ☰
              </button>
            </div>
            <div className="page">
              {!j || dead ? (
                <>
                  <h3>{dead ? 'Journey Ended' : 'A New Journey'}</h3>
                  <p>
                    Face one Enemy at a time. Keep your gains and Damage between fights. Return to town
                    to Rest and trade. Clear a dungeon to Train and Improve.
                  </p>
                  {action('New Journey', 'New Journey', true)}
                  {j && action('Party', 'Final Build')}
                  {action('Journey Menu', 'Saves & Options')}
                </>
              ) : (
                <>
                  <button className="journal-card" onClick={() => open('Party')}>
                    <Figure look={j.looks.player} />
                    <span>
                      {j.identity.name} · Party
                      <small>
                        Damage {j.party.field[0].damage} / {j.party.field[0].threshold}
                      </small>
                    </span>
                  </button>
                  {pending ? (
                    <>
                      {action(pending, pending, true)}
                      <p>Finish this choice before continuing.</p>
                    </>
                  ) : (
                    <>
                      <button
                        className="gold"
                        disabled={j.party.field[0].defeated}
                        onClick={() => send({ type: 'explore' })}
                      >
                        Leave Town
                      </button>
                      {action('Rest')}
                      {action('Market')}
                      {action('Fusion')}
                      {action(
                        'Flaws',
                        'Flaws · ' + j.party.build.skills.filter((p) => p.fn === 'Flaw').length
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          </aside>
        </>
      )}

      {modal && (
        <Modal key={modal + '-' + j?.history.length} title={modal} close={() => open(undefined)}>
          {modal === 'Discoveries' ? (
            <Records journal={journal} />
          ) : Content && j ? (
            <Content j={j} send={send} />
          ) : modal === 'Party' && j ? (
            <Sheet s={j.party} name={j.identity.name} />
          ) : modal === 'New Journey' ? (
            <Draft launch={launch} />
          ) : (
            <div className="menu">
              {j && (
                <p>
                  {j.attempts} Encounters · {j.wins} Victories
                </p>
              )}
              {tools}
              <button onClick={() => open('Discoveries')}>Discoveries</button>
              {action('New Journey')}
              <button onClick={() => props.toggle(!props.audio)}>
                {props.audio ? 'Mute Sound' : 'Enable Sound'}
              </button>
              {props.update && (
                <button disabled={saved !== j} onClick={props.update}>
                  Save & Update
                </button>
              )}
            </div>
          )}
        </Modal>
      )}
    </main>
  )
}
