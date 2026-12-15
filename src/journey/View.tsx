import { Field } from '../dungeon/Field.tsx'
import { Records, useJournal } from '../dungeon/Journal.tsx'
import { mission } from '../dungeon/explore.ts'
import type { Ware } from '../pixels.ts'
import { useEffect, useMemo, useState, useRef } from 'react'
import { Modal } from '../Modal.tsx'
import { choices, type Choice } from '../generation.ts'
import { readSlot, writeSlot } from '../storage.ts'
import { chime, unlock } from '../sound.ts'
import { Encounters, type Props } from '../encounters/Encounters.tsx'
import { Figure } from '../encounters/Field.tsx'
import { Goal, RecordSheet } from '../encounters/Info.tsx'
import type { Kind } from '../encounters/generate.ts'
import {
  journey,
  scout,
  advance,
  payout,
  routes,
  restore,
  encode,
  slot,
  type Journey,
  type Act,
} from './journey.ts'
import {
  Rest,
  Improve,
  Fusion,
  Market,
  Flaws,
  Icon,
  Sheet,
  Prize,
  Evolve,
  type Screen,
} from './Services.tsx'
import './journey.css'

const rand = () => crypto.getRandomValues(new Uint32Array(1))[0]
function Draft({ launch }: { launch: (j: Journey) => void }) {
  const [seed, set] = useState(() => String(rand()))
  const [choice, select] = useState<Choice>(0)
  const j = useMemo(
    () => (/^\d+$/.test(seed) && Number(seed) <= 0xffffffff ? journey(Number(seed), choice) : undefined),
    [seed, choice]
  )
  return (
    <div className="planning">
      <div className="seed-row">
        <label>
          Seed{' '}
          <input
            aria-label="Journey Seed"
            inputMode="numeric"
            value={seed}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <button onClick={() => set(String(rand()))}>Reroll</button>
      </div>
      <div className="contracts">
        {choices.map((i) => (
          <button key={i} aria-pressed={i === choice} onClick={() => select(i)}>
            Build {i + 1}
          </button>
        ))}
      </div>
      {j ? (
        <>
          <button className="gold" onClick={() => launch(j)}>
            Start Journey
          </button>
          <h3>Starting Skills · 600 BP + 100 Universal BP</h3>
          <Sheet s={j.party} />
        </>
      ) : (
        <p>Enter a seed from 0 to 4294967295.</p>
      )}
    </div>
  )
}
function Depart({ j, send }: Screen) {
  const [kind, choose] = useState<Kind>('Skirmish')
  const run = useMemo(() => scout(j, kind), [j, kind])
  return (
    <>
      <div className="picks">
        {routes(j).map((k) => (
          <button key={k} aria-pressed={k === kind} onClick={() => choose(k)}>
            {k}
          </button>
        ))}
      </div>
      <p>
        {j.wins < 3 ? 'Elite opens after three victories. ' : ''}
        {!j.elites ? 'Defeat an Elite to unlock Boss.' : ''}
      </p>
      <h3>
        <Figure look={run.cast.enemy0} />
        {run.cast.enemy0.name}
        <small>{run.tiers.enemy0}</small>
      </h3>
      <p>
        <Goal run={run} />
        {run.combat.objectives.length > 0 ? ' or defeat the Enemy.' : ''}
      </p>
      {j.objective && (
        <p>
          Overcome {j.objective.name} · {j.objective.kind} Objectives left · {j.objective.remaining}
        </p>
      )}
      <button className="gold" onClick={() => send({ type: 'depart', kind })}>
        Begin {kind} · Win {payout(j)}¤
      </button>
      <details>
        <summary>Inspect Enemy</summary>
        <RecordSheet run={run} id="enemy0" />
      </details>
      <details>
        <summary>Inspect Party</summary>
        <Sheet s={j.party} />
      </details>
    </>
  )
}
const panels = {
  Depart: Depart,
  'Rest & Train': Rest,
  Market: Market,
  Fusion: Fusion,
  Flaws: Flaws,
  Rewards: Prize,
  Evolution: Evolve,
  Improvement: Improve,
}
type Panel =
  keyof typeof panels | 'New Journey' | 'Journey Menu' | 'Party' | 'Flooded Belfry' | 'Discoveries'
export function JourneyView(props: Props) {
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
  }, [])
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
      if (props.audio && a.type !== 'walk' && a.type !== 'wait')
        chime(a.type === 'finish' || a.type === 'evolve' ? [392, 494, 587, 784] : [494, 659])
      set(next)
      open(
        next.evolution
          ? 'Evolution'
          : next.offer
            ? 'Rewards'
            : next.party.pending || next.party.phase === 'improve'
              ? 'Improvement'
              : undefined
      )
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
            a.download = 'journey-' + j.seed + '.json'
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
  const pending = j?.evolution
    ? 'Evolution'
    : j?.offer
      ? 'Rewards'
      : j?.party.pending || j?.party.phase === 'improve'
        ? 'Improvement'
        : undefined
  const road = j?.place === 'road',
    dead = j?.place === 'dead'
  const Content = modal && modal in panels ? panels[modal as keyof typeof panels] : undefined
  function action(panel: Panel, icon: Ware, title: string = panel, gold = false, disabled = false) {
    return (
      <button className={gold ? 'gold' : ''} disabled={disabled} onClick={() => open(panel)}>
        <Icon id={icon} />
        {title}
      </button>
    )
  }
  return (
    <main
      className={j?.place === 'belfry' ? 'journey vault' : 'journey'}
      onPointerDown={() => {
        if (props.audio) unlock()
      }}
      onKeyDown={() => {
        if (props.audio) unlock()
      }}
    >
      {j?.place === 'belfry' && j.dungeon ? (
        <Field
          j={j}
          send={send}
          menu={() => open('Journey Menu')}
          party={() => open('Party')}
          paused={!!modal || !!pending}
          resume={pending ? { title: pending, open: () => open(pending) } : undefined}
          variant={journal.book.variant}
          saved={saved === j}
        />
      ) : (
        <>
          <div className={'town' + (road ? ' road' : '')}>
            <div className="place">
              <span>{road ? 'Bellwater Causeway' : 'Bellwater'}</span>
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
                    to Rest, Train and trade.
                  </p>
                  {action('New Journey', 'compass', 'New Journey', true)}
                  {j && action('Party', 'ledger', 'Final Build')}
                  {action('Journey Menu', 'purse', 'Saves & Options')}
                  <button onClick={() => (location.hash = 'encounters')}>Encounters</button>
                  <button onClick={props.exit}>Return to Duel</button>
                </>
              ) : (
                <>
                  <button className="journal-card" onClick={() => open('Party')}>
                    <Figure look={j.looks.player} />
                    <span>
                      Rowan · Party
                      <small>
                        Damage {j.party.field[0].damage} / {j.party.field[0].threshold}
                      </small>
                    </span>
                  </button>
                  {pending ? (
                    <>
                      {action(pending, 'crystal', pending, true)}
                      <p>Finish this choice before continuing.</p>
                    </>
                  ) : (
                    <>
                      {!road &&
                        action(
                          'Flooded Belfry',
                          'bell',
                          j.dungeon ? 'Revisit Belfry' : 'Flooded Belfry',
                          true,
                          j.party.field[0].defeated
                        )}
                      {action(
                        'Depart',
                        'compass',
                        road ? 'Continue' : 'Depart',
                        true,
                        j.party.field[0].defeated
                      )}
                      {road ? (
                        <>
                          <p>
                            Next victory · {payout(j)}¤. Returning resets the payout to 10¤. Keep all
                            earnings.
                          </p>
                          <button onClick={() => send({ type: 'return' })}>
                            <Icon id="lantern" />
                            Return to Town
                          </button>
                        </>
                      ) : (
                        <>
                          {action(
                            'Rest & Train',
                            'bell',
                            'Rest & Train' + (j.party.marks.length ? ' · ' + j.party.marks.length : '')
                          )}
                          {action('Market', 'purse')}
                          {action('Fusion', 'crystal')}
                          {action(
                            'Flaws',
                            'bloom',
                            'Flaws · ' + j.party.build.skills.filter((p) => p.fn === 'Flaw').length
                          )}
                        </>
                      )}
                    </>
                  )}
                  <div className="journey-note">
                    {j.objective
                      ? j.objective.kind + ' · ' + j.objective.remaining + ' Remaining'
                      : j.wins < 3
                        ? 'Elite · ' + j.wins + ' / 3 Wins'
                        : j.elites
                          ? 'Boss Available'
                          : 'Elite Available'}
                  </div>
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
          ) : modal === 'Flooded Belfry' && j ? (
            <>
              <h3>
                Expedition · {j.dungeon ? (j.dungeon.complete ? 'Completed' : 'Active') : 'Undiscovered'}
              </h3>
              <p>
                {j.dungeon
                  ? mission[j.dungeon.goal]
                  : 'Explore the submerged bell tower. Find each floor’s brass key and open the way forward.'}
              </p>
              <p>
                Tap paths or use the arrows. Approach a marker to interact. Exit through the green
                doorway to secure your earnings. A Consequence forfeits unspent earnings.
              </p>
              <button className="gold" onClick={() => send({ type: 'enter' })}>
                {j.dungeon ? 'Revisit Dungeon' : 'Enter Dungeon'}
              </button>
              {(!j.dungeon || j.dungeon.complete) && (
                <>
                  {j.dungeon && (
                    <button
                      onClick={() => {
                        if (confirm('Replace the completed Belfry with a fresh dungeon?'))
                          send({ type: 'enter', renew: true })
                      }}
                    >
                      Regenerate Dungeon
                    </button>
                  )}
                  {j.elites > 0 && (
                    <button
                      onClick={() => {
                        if (
                          !j.dungeon ||
                          confirm('Replace the completed Belfry with a guarded dungeon?')
                        )
                          send({ type: 'enter', renew: !!j.dungeon, boss: true })
                      }}
                    >
                      Guardian Challenge · Boss
                    </button>
                  )}
                  {journal.book.achievements.includes('Bell Keeper') && (
                    <button
                      onClick={() => {
                        if (!j.dungeon || confirm('Replace the completed Belfry with a Moonlit Belfry?'))
                          send({ type: 'enter', renew: !!j.dungeon, moon: true })
                      }}
                    >
                      Moonlit Belfry
                    </button>
                  )}
                </>
              )}
            </>
          ) : Content && j ? (
            <Content j={j} send={send} />
          ) : modal === 'Party' && j ? (
            <Sheet s={j.party} />
          ) : modal === 'New Journey' ? (
            <Draft launch={launch} />
          ) : (
            <div className="menu">
              {j && (
                <p>
                  Seed {j.seed} · Build {j.choice + 1} · {j.attempts} Encounters · {j.wins} Victories
                </p>
              )}
              {tools}
              <button onClick={() => open('Discoveries')}>Discoveries</button>
              {action('New Journey', 'compass')}
              <button onClick={() => props.toggle(!props.audio)}>
                {props.audio ? 'Mute Sound' : 'Enable Sound'}
              </button>
              {props.update && (
                <button disabled={saved !== j} onClick={props.update}>
                  Save & Update
                </button>
              )}
              <button onClick={() => (location.hash = 'encounters')}>Encounters</button>
              <button onClick={props.exit}>Return to Duel</button>
            </div>
          )}
        </Modal>
      )}
    </main>
  )
}
