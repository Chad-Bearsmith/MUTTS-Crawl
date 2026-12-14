import { active, nameOf } from './rules/conditions.ts'
import { Reference } from './Reference.tsx'
import { createContext, useContext, useMemo, useState, useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-10/latin-400.css'
import '@fontsource/nunito-sans/latin-700.css'
import './style.css'
import './bellwater.css'
import { mount, type Frame } from './scene.ts'
import { castArt } from './creatures.ts'
import { Pixel, Sigil } from './Pixel.tsx'
import { sprite, artReady } from './art.ts'
import {
  start,
  actionsOf,
  adjustedTotal,
  restriction,
  step,
  controller,
  legal,
  ai,
  threshold,
  defeated,
  retention,
  zones,
  zoneCmd,
  type State,
  type Command,
  type Side,
  type Unit,
  type Pool,
  getActor,
  unitName,
  skillOf,
  usedSkill,
  bodyOf,
  generatedKit,
  flawsFor,
  decidingUnit,
  present,
  partyIds,
  onField,
  summons,
  pools,
  orders,
} from './engine.ts'
import {
  BuildFlaws,
  FlawInfo,
  SkillInfo,
  IndependentInfo,
  TagLine,
  UniversalInfo,
} from './SkillInfo.tsx'
import {
  rolledSkills,
  choices,
  generate,
  price,
  type Builds,
  type Choice,
  type Loadout,
} from './generation.ts'
import { elements, regions, type Region } from './bellwater.ts'
import { skills, names } from './skills.ts'
import { independents, independentTags, sandboxBudget, type IndependentId } from './independent.ts'
import { loadRun, saveRun, serialize, readSave } from './storage.ts'
import { unlock, chime } from './sound.ts'

const Portraits = createContext(castArt())
const faces = new Map<string, string>()
function Face({ id, size = 38 }: { id: Unit; size?: number }) {
  const art = useContext(Portraits)[id]
  if (!faces.has(art)) faces.set(art, sprite(art, 'face').toDataURL())
  return <img data-look={art} src={faces.get(art)} width={size} height={size} alt="" draggable={false} />
}
const paths = {
  close: 'M5 5L19 19M5 19L19 5',
  expand: 'M4 10V4H10 M14 4H20V10 M20 14V20H14 M10 20H4V14',
  left: 'M15 5L8 12L15 19',
  right: 'M9 5L16 12L9 19',
  down: 'M5 9L12 16L19 9',
}
function Glyph({ id }: { id: keyof typeof paths }) {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[id]} />
    </svg>
  )
}
const romans = ['', 'I', 'II', 'III', 'IV', 'V']
function Hud({ s, i }: { s: State; i: Side }) {
  const a = s.actors[i],
    max = threshold(a)
  return (
    <div
      className={'hud side' + i}
      title={`Health ${a.health} · Stamina ${a.stamina} · Damage Value ${a.damage}/${max}`}
    >
      <Face id={i} size={62} />
      <div className="stats">
        <div className="name">
          {names[i]} {a.mode !== 0 && <span title="Next Skill Roll">{a.mode > 0 ? 'ADV' : 'DIS'}</span>}
        </div>
        <div className="life" title={`Damage Value ${a.damage} / Defeat Threshold ${max}`}>
          <Pixel id="heart" />
          <div
            className="meter"
            role="meter"
            aria-label="Damage remaining until Defeat"
            aria-valuenow={max - a.damage}
            aria-valuemin={0}
            aria-valuemax={max}
          >
            <div style={{ width: (max ? 100 - (a.damage / max) * 100 : 0) + '%' }} />
          </div>
          <b>
            {max - a.damage}
            <small>/{max}</small>
          </b>
        </div>
        <div className="ap" title={`Retain up to ${retention(a)} AP at end of turn`}>
          <span>AP</span>
          <div>
            {Array.from({ length: Math.max(retention(a), a.ap) }, (_, k) => (
              <i key={k} className={k < a.ap ? 'lit' : ''} />
            ))}
          </div>
          <b>{a.ap}</b>
        </div>
      </div>
    </div>
  )
}
function Conditions({ s, id }: { s: State; id: Unit }) {
  const a = getActor(s, id)
  const values = active(a.conditions).map(
    (c) => nameOf(c) + ' ' + c.magnitude + (c.static ? ' (Static)' : '')
  )
  return values.length ? <p className="conditions">{values.join(' · ')}</p> : null
}
function ZoneDetails({ s, zone }: { s: State; zone: number }) {
  const units: Unit[] = [0, ...onField(s), 1]
  return (
    <div className="occupants">
      {units
        .filter((id) => getActor(s, id).zone === zone)
        .map((id) => {
          const a = getActor(s, id)
          const shared = typeof id === 'string' && !bodyOf(s, id).autonomous
          return (
            <div key={id}>
              <Face id={id} size={62} />
              <div>
                {typeof id !== 'string' && <strong>{unitName(s, id)} · </strong>}
                {id === 1 ? 'Enemy' : id === 0 ? 'Player' : 'Independent Skill'}
                <p>
                  {defeated(a) ? 'Defeated' : shared ? 'Shares AP' : a.ap + ' AP'} ·{' '}
                  {threshold(a) - a.damage}/{threshold(a)} remaining
                </p>
                <Conditions s={s} id={id} />
                {typeof id === 'string' && (
                  <IndependentInfo body={bodyOf(s, id)} name={unitName(s, id)} />
                )}
              </div>
            </div>
          )
        })}
    </div>
  )
}

function Stage({
  region,
  s,
  source,
  zone,
  inspect,
  select,
}: {
  region: Region
  inspect: (n: number) => void
  s: State
  source: Unit
  zone: number
  select: (n: number) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const view = useRef<Frame>({ state: s, preview: zone, source })
  view.current = { state: s, preview: zone, source }
  useEffect(() => mount(root.current!, view, region), [region])
  const hero = s.actors[0].zone || zone,
    foe = s.actors[1].zone
  const deploy = s.phase === 'deploy' && s.turn === 0
  const label =
    s.phase === 'deploy'
      ? 'Deployment'
      : s.phase === 'recover'
        ? 'Recovery'
        : s.phase === 'won'
          ? 'Victory'
          : ['defeat', 'dead', 'survived'].includes(s.phase)
            ? 'Defeat'
            : controller(s)
              ? 'Enemy Turn'
              : ['react', 'late', 'counter', 'counterLate'].includes(s.phase)
                ? 'Reaction'
                : s.phase === 'critical' || s.phase === 'loss'
                  ? 'Critical!'
                  : 'Your Turn'
  return (
    <section className="stage" aria-label={regions[region] + ' battlefield'}>
      <div className="scene" ref={root} aria-hidden="true" />
      <div className="hudrow">
        <Hud i={0} s={s} />
        <div className="round">
          <small>Round {String(s.round).padStart(2, '0')}</small>
          <span>{label}</span>
        </div>
        <Hud i={1} s={s} />
      </div>
      <div className="zonebar">
        {zones.map((n) => {
          const occupants = onField(s).filter((id) => (getActor(s, id).zone || hero) === n)
          const ally = occupants.length > 0
          const status = [
            ...occupants.map((id) => unitName(s, id)),
            hero === n ? 'Rowan' : '',
            foe === n ? 'Lantern Frog' : '',
          ]
            .filter(Boolean)
            .join(' + ')
          return (
            <button
              key={n}
              disabled={deploy ? n === foe : s.phase === 'deploy' || !status}
              aria-haspopup={deploy ? undefined : 'dialog'}
              onClick={() => (deploy ? select(n) : inspect(n))}
              aria-label={`Zone ${n} ${status}`}
              title={status || undefined}
              aria-pressed={deploy ? n === hero : undefined}
              className={`zone ${ally ? 'ally' : ''} ${hero === n ? 'player' : ''} ${foe === n ? 'foe' : ''}`}
            >
              <span>{romans[n]}</span>
              {ally && <b aria-hidden="true">{occupants.length}</b>}
            </button>
          )
        })}
      </div>
    </section>
  )
}
function Log({ s, full = false, expand }: { s: State; full?: boolean; expand?: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight
  }, [s])
  return (
    <div className={'log ' + (full ? 'full' : 'panel')}>
      {!full && (
        <div className="title">
          <Pixel id="scroll" />
          Battle Log
          <button onClick={expand} aria-label="Expand Battle Log">
            <Glyph id="expand" />
          </button>
        </div>
      )}
      <div ref={box} className="entries" role="log" tabIndex={0}>
        {s.events.map((e, j) => (
          <div className={'event-' + e.kind} key={j}>
            {e.side !== null && (
              <strong className={'who' + (typeof e.side === 'string' ? 2 : e.side)}>
                {e.side === 1 ? 'Frog' : unitName(s, e.side)}
              </strong>
            )}
            {e.text}
          </div>
        ))}
      </div>
    </div>
  )
}
function Party({
  open,
  s,
  send,
  source,
  choose,
  payer,
  payFrom,
}: {
  s: State
  send: (cmd: Command) => void
  source: Unit
  open: (d: DialogName) => void
  choose: (id: Unit) => void
  payer: Unit
  payFrom: (pool: Pool) => void
}) {
  const ids = partyIds(s)
  const summonList = summons(s)
  if (s.phase === 'deploy' && s.turn === 0)
    return (
      <section className="generated-intro">
        <button className="inspect" onClick={() => open('sheet')}>
          <Pixel id="scroll" />
          <span>
            {s.builds ? 'Build ' + (s.builds.choice + 1) : 'Rowan'}
            <small>View Skills · {s.builds ? 600 : sandboxBudget(ids).spent} BP</small>
          </span>
          {ids.map((id) => (
            <Face id={id} size={30} key={id} />
          ))}
        </button>
        <button onClick={() => open('draft')}>
          <Pixel id="dice" />
          Roll Builds
        </button>
        {summonList.map(({ id, cmd }) => (
          <button key={id} aria-pressed={s.party[id]!.deployed} onClick={() => send(cmd)}>
            {unitName(s, id)} · {s.party[id]!.deployed ? 'Start Deployed' : 'Start Withdrawn'}
          </button>
        ))}
      </section>
    )
  if (!ids.length) return null
  const choosing = s.phase === 'turn' && s.turn === 0
  const payment =
    typeof source === 'string' &&
    pools(s, source).length === 2 &&
    (choosing || s.phase === 'react' || s.phase === 'late')
  return (
    <section
      className={'party' + (ids.length > 1 ? ' group' : '')}
      aria-label="Rowan and Independent Skills"
    >
      <div className="switch">
        <button
          aria-label="Command Rowan"
          aria-pressed={source === 0}
          disabled={!choosing}
          onClick={() => choose(0)}
        >
          <Face id={0} size={34} />
          <span>
            Rowan<small>{s.actors[0].ap} AP</small>
          </span>
        </button>
        {ids.map((id) => {
          const c = s.party[id]!,
            kit = independents[id],
            u = c.unit,
            max = threshold(u),
            out = defeated(u)
          const mode = u.mode > 0 ? ' · ADV' : u.mode < 0 ? ' · DIS' : ''
          const status = c.removed ? 'Removed' : !c.deployed ? 'Withdrawn' : out ? 'Defeated' : null
          const zoneLabel = status ?? 'Zone ' + romans[u.zone] + mode
          const balance = bodyOf(s, id).autonomous ? u.ap + ' own AP' : 'Shares AP'
          return (
            <button
              key={id}
              aria-label={'Command ' + kit.name}
              aria-description={zoneLabel + ', ' + (max - u.damage) + ' until Defeat. ' + balance}
              aria-pressed={source === id}
              disabled={!choosing || !present(s, id) || out}
              onClick={() => choose(id)}
            >
              <Face id={id} size={46} />
              <span>
                <b className="unit-title">
                  {kit.name} ·{' '}
                  {status ?? (
                    <>
                      <span className="zone-word">Zone </span>
                      {romans[u.zone]}
                      {mode}
                    </>
                  )}
                </b>
                <small>{balance}</small>
              </span>
              <span className="hearts">
                <Pixel id="heart" />
                {max - u.damage}/{max}
              </span>
            </button>
          )
        })}
      </div>
      <div className="party-tools">
        {payment ? (
          <div className="payment">
            Spend From{' '}
            {(['own', 'shared'] as const).map((pool) => {
              const id = pool === 'own' ? source : 0
              return (
                <button key={pool} aria-pressed={id === payer} onClick={() => payFrom(pool)}>
                  {unitName(s, id)} · {getActor(s, id).ap} AP
                </button>
              )
            })}
          </div>
        ) : (
          !summonList.length && (
            <span className="hint">
              {typeof source === 'string' ? (
                'Spend ' + unitName(s, payer) + '’s AP'
              ) : ids.length === 1 ? (
                <TagLine list={bodyOf(s, ids[0]).list} />
              ) : (
                'End Turn ends the turn for everyone.'
              )}
            </span>
          )
        )}
        {summonList.map(({ id, cmd }) => (
          <button key={id} className="recall" onClick={() => send(cmd)}>
            {s.party[id]!.deployed ? 'Withdraw' : 'Summon'} {unitName(s, id)} · Free
          </button>
        ))}
      </div>
    </section>
  )
}
function SkillRows({ kit }: { kit: Loadout }) {
  return (
    <div className="skill-rows">
      {rolledSkills(kit).map((k) => (
        <SkillInfo key={k.name} skill={k} extra={k.bp + ' BP'} />
      ))}
      {kit.passive && <SkillInfo skill={kit.passive} extra={kit.passive.bp + ' BP'} />}
    </div>
  )
}
function BuildSheet({ g, s }: { g: Builds; s?: State }) {
  const { rowan, frog, allies } = g
  return (
    <div className="sheet">
      <h3>
        <Face id={0} size={34} />
        Rowan · Build {g.choice + 1}
        <small>{price(rowan) + Object.values(allies).reduce((v, c) => v + c.bp, 0)} BP</small>
      </h3>
      <div>
        <UniversalInfo {...rowan} />
      </div>
      <SkillRows kit={rowan} />
      {s && <p>Marked for Improvement · {s.actors[0].marks.join(', ') || 'None'}</p>}
      {s?.flaw !== undefined && <FlawInfo flaw={flawsFor(s)[s.flaw]} />}
      {(Object.keys(allies) as IndependentId[]).map((id) => {
        const c = allies[id]!
        return (
          <section key={id}>
            <h3>
              <Face id={id} size={32} />
              Independent Skill <small>{c.bp + ' BP'}</small>
            </h3>
            <IndependentInfo name={independents[id].name} body={c} />
            {c.flaws && <BuildFlaws flaws={c.flaws} current={s?.party[id]?.unit.conditions} />}
            <SkillRows kit={c} />
            {s && <p>Marked for Improvement · {s.party[id]!.unit.marks.join(', ') || 'None'}</p>}
          </section>
        )
      })}
      <p>Flexible Basic · 600 Skill BP + 100 Universal BP</p>
      <details className="opponent">
        <summary>Lantern Frog · {frog.theme}</summary>
        <div>
          <UniversalInfo {...frog} />
        </div>
        <SkillRows kit={frog} />
        <BuildFlaws flaws={frog.flaws} current={s?.actors[1].conditions} />
        <p>
          Basic Foe · 400 Skill BP including 100 from Flaws, plus 100 Universal BP. The separate 100
          Expertise BP remain unspent in combat.
        </p>
      </details>
    </div>
  )
}
function Draft({
  initial,
  initialSeed,
  reset,
}: {
  initial: State
  initialSeed: string
  reset: (s: State) => void
}) {
  const [seed, setSeed] = useState(initialSeed)
  const [choice, select] = useState<Choice>(initial.builds?.choice ?? 0)
  const valid = /^\d+$/.test(seed) && Number(seed) <= 0xffffffff
  const options = useMemo(
    () => (valid ? choices.map((i) => generate(Number(seed), i)) : []),
    [seed, valid]
  )
  const g = options[choice]
  return (
    <div className="draft">
      <div className="seed-row">
        <label>
          Seed
          <input
            aria-label="Build Seed"
            inputMode="numeric"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
          />
        </label>
        <button onClick={() => setSeed(String(crypto.getRandomValues(new Uint32Array(1))[0]))}>
          <Pixel id="dice" />
          Reroll
        </button>
      </div>
      {g ? (
        <Portraits.Provider value={castArt(Number(seed))}>
          <p>
            Choose Rowan’s build. The frog stays the same for this seed. Tap a Skill name for a summary
            or a Tag for its rule.
          </p>
          <div className="draft-picks">
            {options.map((o) => {
              const ids = Object.keys(o.allies) as IndependentId[]
              return (
                <button
                  key={o.choice}
                  aria-pressed={choice === o.choice}
                  onClick={() => select(o.choice)}
                >
                  <span>
                    {rolledSkills(o.rowan).map((k) => (
                      <Sigil key={k.name} skill={k} />
                    ))}
                    {o.rowan.passive && <Sigil skill={o.rowan.passive} />}
                    {ids.map((id) => (
                      <Face key={id} id={id} size={24} />
                    ))}
                  </span>
                  Build {o.choice + 1}
                  <small>
                    {o.rowan.attacks.length} Attacks ·{' '}
                    {ids.length
                      ? ids.length + ' Independent Skill' + (ids.length === 1 ? '' : 's')
                      : 'Rowan'}
                  </small>
                </button>
              )
            })}
          </div>
          <BuildSheet g={g} />
          <div className="confirm-draft">
            <small>Replaces this duel</small>
            <button className="gold" onClick={() => reset(start(Number(seed), choice))}>
              Use Build <Glyph id="right" />
            </button>
          </div>
        </Portraits.Provider>
      ) : (
        <p role="alert">Use a whole number from 0 to 4294967295.</p>
      )}
    </div>
  )
}
function Build({ s }: { s: State }) {
  if (s.builds) return <BuildSheet g={s.builds} s={s} />
  const a = s.actors[0],
    ids = partyIds(s),
    { spent, limit } = sandboxBudget(ids)
  return (
    <div className="build">
      <h3>Rowan</h3>
      <UniversalInfo {...a} />
      <SkillRows kit={{ theme: '', attacks: [skills.strike, skills.fire], defend: skills.defend }} />
      {s.flaw !== undefined && <FlawInfo flaw={flawsFor(s)[s.flaw]} />}
      <p>Marked for Improvement · {a.marks.join(', ') || 'None'}</p>
      {ids.map((id) => {
        const c = s.party[id]!,
          kit = independents[id]
        return (
          <section key={id}>
            <IndependentInfo name={kit.name} body={kit} />
            <SkillRows kit={{ theme: '', attacks: [kit.attack], defend: kit.defend }} />
            <p>Marked for Improvement · {c.unit.marks.join(', ') || 'None'}</p>
          </section>
        )
      })}
      <p>
        Combined Skill budget · {spent}/{limit} BP plus 100 Universal BP
      </p>
    </div>
  )
}
function Rules({ s }: { s: State }) {
  return (
    <>
      <p>
        Defeat the Lantern Frog in combat. Inspect a Skill name or Tag for its effects. Use declares the
        Skill. Deploy, then spend Action Points (AP) on your turn. Hold some back to Defend.
      </p>
      <details open>
        <summary>Combat Zones & Turns</summary>
        <p>
          Each step costs 1 AP. Each Range Tag is an exact distance. [0] includes your own zone. A Skill
          with 0 and 2 cannot hit at 1. Target the frog by default, or change targets with the Target
          button. Initiative uses Stamina. Deployment and an empty Surprise Round precede Round 3.
        </p>
        <p>
          Roll Stamina each turn. Gain 2 AP on failure, or 2 plus Final Degrees of Success divided by 25
          (rounded up) on success. Critical Success starts at 3 instead. Critical Failure gives next-roll
          Disadvantage. Only the end-of-turn balance is capped, at Stamina ÷ 10 rounded up.
        </p>
      </details>
      <details>
        <summary>Rolls, Damage & Reactions</summary>
        <p>
          Roll D100 at or below the Skill Total. Advantage uses the lower of the roll and its digit
          reversal. Disadvantage uses the higher. [Lucky] grants Advantage. Advantage and Disadvantage
          cancel. Doubles, including 100, are Critical. Unless specified, Critical Failure costs 1 extra
          AP if available, otherwise Disadvantage on your next roll.
        </p>
        <p>
          Degrees = Skill Total minus roll. Defend normally costs 1 AP and subtracts successful
          opposition before an Attack resolves. You can pass unless [Automatic] applies. Late Defend
          cannot change the result. No Reaction can be used twice on one event.
        </p>
        <p>
          Negative Final Degrees fail. Zero succeeds for zero Damage unless the roll was a Critical
          Failure. The hearts show how much Damage remains until Defeat. Defeat Threshold = Health × 3.
          Choose Death or a lasting Flaw to end this sandbox duel.
        </p>
      </details>
      <details>
        <summary>Independent Skills</summary>
        <p>
          Each new Independent Skill costs 100 BP. Its own 100 Flaw Points fund its first Skill. They
          deploy with Rowan unless a Tag such as [Summon] gives a choice. Select a portrait below the
          bridge to act on Rowan’s turn. End Turn ends the shared turn. Only targets with [Defend] can
          use it here. Choose whose AP to spend before rolling when both pools are available. Independent
          Skills cannot spend each other’s AP. If several are Defeated, choose the order of their Health
          rolls.
        </p>
        <p>
          Each Independent Skill has its own Combat Zone, Skills and Damage Value. Its Skill Total is its
          Health. It has no Stamina roll or AP threshold. Private AP expires when Rowan’s next turn
          starts.
        </p>
        <p>
          A Defeated Independent Skill loses its own AP. On Rowan’s next turn it rolls Health. A Critical
          Success reduces Damage by Final Degrees. In fixed builds, Cog and Glim have Health 10, so
          neither can roll a Critical Success at their current totals. A Critical Failure removes it for
          the duel. Withdrawing a Summon suspends its effects and cannot refresh AP within a turn.
        </p>
        {Object.entries(independentTags).map(([t, r]) => (
          <p key={t}>
            <b>[{t}]</b> {r.text}
          </p>
        ))}
      </details>
      <details>
        <summary>Skills & Tags</summary>
        {!s.builds && (
          <p>
            Lantern Frog · Health {s.actors[1].health} · Stamina {s.actors[1].stamina}. Both duelists
            share the Action and Reaction Skills below.
          </p>
        )}
        <Build s={s} />
      </details>
      <details>
        <summary>Keyboard</summary>
        <p>
          Use 1–5 to select a zone and Enter to deploy. A and D move. For generated Actions, count from 1
          across each row, starting at the top left. In fixed duels S uses Strike or Bell Bash, F casts
          the selected fighter’s fire Skill. E ends the turn. R uses the offered Reaction, P passes. Tab
          and Enter also work on every button. Escape closes dialogs.
        </p>
      </details>
      <Reference />
      <p className="credit">
        MUTTS SRD 33 by Chad Bearsmith ·{' '}
        <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a> · Adapted for
        this duel.
      </p>
    </>
  )
}
type DialogName = number | 'draft' | 'sheet' | 'book' | 'restart' | 'log' | 'death'
function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current!.showModal()
  }, [])
  return (
    <dialog ref={dialog} aria-label={title} onCancel={close}>
      <header>
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <Glyph id="close" />
        </button>
      </header>
      {children}
    </dialog>
  )
}
function Controls({
  s,
  source,
  payer,
  zone,
  send,
  open,
  select,
}: {
  s: State
  source: Unit
  payer: Unit
  zone: number
  send: (cmd: Command) => void
  open: (d: DialogName) => void
  select: (z: number) => void
}) {
  const [aim, target] = useState<Unit>(1)
  const [picking, pick] = useState(false)
  const targetButton = useRef<HTMLButtonElement>(null)
  function closePicker() {
    pick(false)
    requestAnimationFrame(() => targetButton.current?.focus({ preventScroll: true }))
  }
  const distanceTo = (id: Unit) => Math.abs(getActor(s, source).zone - getActor(s, id).zone)
  const targets: Unit[] = [1, source, ...([0, ...onField(s)] as Unit[]).filter((id) => id !== source)]
  const selected = targets.includes(aim) ? aim : 1
  const available = orders(s).filter((o) => o.source === source && o.payer === payer)
  const command = (action: number | 'strike' | 'fire' | 'left' | 'right' | 'defend', to = source) =>
    available.find((o) => o.action === action && o.target === to)?.cmd
  const kit = typeof source === 'string' ? independents[source] : null
  const generated = generatedKit(s, source)
  const body = typeof source === 'string' ? bodyOf(s, source) : null
  const points = getActor(s, payer).ap
  const a = s.actors[0],
    b = s.actors[1],
    opts = legal(s),
    deploy = s.phase === 'deploy'
  const allowed = (cmd?: Command) => !!cmd && opts.includes(cmd)
  const cpu = controller(s) === 1
  const attack = command('strike', selected),
    fire = command('fire', selected),
    left = command('left'),
    right = command('right'),
    defend = command('defend'),
    paidDefense = available.find((o) => o.action === 'defend' && o.cmd !== 'free-defend')?.cmd
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog') || cpu)
        return
      if (s.phase === 'move' && /^[1-5]$/.test(e.key)) {
        const cmd = opts.find((c) => c === 'zone' + e.key)
        if (cmd) send(cmd)
        return
      }
      if (deploy && /^[1-5]$/.test(e.key) && +e.key !== b.zone) {
        select(+e.key)
        return
      }
      if (e.key === 'Enter' && (e.target as HTMLElement).closest('button,summary,a')) return
      if (generated && s.phase === 'turn' && /^[1-9]$/.test(e.key)) {
        const index = Number(e.key) - 1
        const id = command(index, actionsOf(generated)[index]?.list.includes('Self') ? source : selected)
        if (id) send(id)
        return
      }
      const cmd: Command | undefined = (
        {
          a: left,
          d: right,
          s: attack,
          f: fire,
          r: allowed('oppose') ? 'oppose' : defend,
          p: 'pass',
          e: 'end',
          enter: deploy ? 'zone' + zone : undefined,
        } as Record<string, Command>
      )[e.key.toLowerCase()]
      if (cmd && allowed(cmd)) {
        e.preventDefault()
        send(cmd)
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })
  const title = (label: string, sub: string) => (
    <div className="title">
      <i className="diamond" />
      <span>{label}</span>
      <small>{sub}</small>
    </div>
  )
  if (cpu)
    return (
      <>
        {title('Lantern Frog', 'Enemy Turn')}
        <div className="waiting">
          <Face id={1} size={54} />
          {s.events.at(-1)?.text}
        </div>
      </>
    )
  if (s.phase === 'move' || s.phase === 'remove') {
    const moving = s.phase === 'move'
    return (
      <>
        {title(moving ? 'Choose Your Zone' : 'Choose a Bane', moving ? '[Move]' : '[Remove Bane]')}
        <Conditions s={s} id={decidingUnit(s)} />
        <div className="actions">
          {opts.map((cmd) => (
            <button key={cmd} onClick={() => send(cmd)}>
              {moving
                ? 'Zone ' +
                  cmd.at(-1) +
                  (Number(cmd.at(-1)) === getActor(s, decidingUnit(s)).zone ? ' · Stay' : '')
                : cmd.slice(7)}
            </button>
          ))}
        </div>
      </>
    )
  }
  if (deploy)
    return (
      <>
        {title('Choose Your Zone', 'Deployment')}
        <p>
          {b.zone ? 'Pick a starting zone.' : 'You deploy before the frog.'} Moving later costs 1 AP per
          zone.
        </p>
        <div className="deploy">
          <div className="stepper">
            <button
              aria-label="Previous Zone"
              disabled={!zones.some((z) => z < zone && z !== b.zone)}
              onClick={() => select(zones.filter((z) => z < zone && z !== b.zone).at(-1)!)}
            >
              <Glyph id="left" />
            </button>
            Zone {romans[zone]}
            <button
              aria-label="Next Zone"
              disabled={!zones.some((z) => z > zone && z !== b.zone)}
              onClick={() => select(zones.find((z) => z > zone && z !== b.zone)!)}
            >
              <Glyph id="right" />
            </button>
          </div>
          <button className="gold" onClick={() => send(zoneCmd(zone as (typeof zones)[number]))}>
            <Pixel id="flag" />
            Deploy
            <Glyph id="right" />
          </button>
        </div>
      </>
    )
  if (s.phase === 'recover')
    return (
      <>
        {title('Health Rolls', 'Choose Who Rolls First')}
        <p>Each Defeated Independent Skill rolls its own Health. The last roll is automatic.</p>
        <div className="choices">
          {s.recovering!.map((id) => (
            <button key={id} onClick={() => send(`recover:${id}`)}>
              <Face id={id} />
              {unitName(s, id)} · {getActor(s, id).health}
            </button>
          ))}
        </div>
      </>
    )
  if (s.phase === 'loss')
    return (
      <>
        {title('Critical Failure', 'Lose 1 AP')}
        <p>Skill cost paid. Choose which remaining pool loses the extra AP.</p>
        <div className="pair">
          <button onClick={() => send('lose-own')}>
            {unitName(s, source)} · {getActor(s, source).ap} AP
          </button>
          <button onClick={() => send('lose-shared')}>Rowan · {a.ap} AP</button>
        </div>
      </>
    )
  if (s.phase === 'critical') {
    const r = s.pending!.opposition ?? s.pending!.defense ?? s.pending!.attack
    return (
      <>
        {title('Critical Success!', 'Choose One')}
        <SkillInfo skill={usedSkill(s, r)} />
        <p>
          {skillOf(s, r.side, r.skill).name} · {r.degrees} degrees · {unitName(s, r.payer)}{' '}
          {getActor(s, r.payer).ap} AP before cost
        </p>
        <div className="choices">
          {(
            [
              ['double', 'Double Degrees'],
              ['free', 'Spend No AP'],
              ['flair', 'Next Roll Advantage'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} onClick={() => send(id)}>
              {label}
            </button>
          ))}
        </div>
      </>
    )
  }
  if (s.phase === 'counter' || s.phase === 'counterLate') {
    const late = s.phase === 'counterLate'
    const defense = s.pending!.defense!
    const k = s.builds!.rowan.oppose!
    return (
      <>
        {title('React to Defend', 'Rowan · ' + a.ap + ' AP')}
        <SkillInfo skill={skillOf(s, defense.side, 'defend')} extra={unitName(s, defense.side)} />
        <p>
          {late
            ? 'Defend has resolved. Oppose cannot change it.'
            : defense.degrees + ' degrees. Oppose this Defend before it resolves or pass.'}
        </p>
        <SkillInfo skill={k} extra="Rowan" />
        <div className="pair">
          <button onClick={() => send('oppose')}>Oppose · 1 AP</button>
          <button onClick={() => send('pass')}>{late ? 'Continue' : 'Pass'}</button>
        </div>
      </>
    )
  }
  if (s.phase === 'react' || s.phase === 'late') {
    const r = s.pending!.attack,
      late = s.phase === 'late'
    return (
      <>
        {title(
          late ? 'After Resolution' : 'Reaction',
          unitName(s, source) +
            ' · ' +
            (source === payer ? '' : unitName(s, payer) + ' ') +
            points +
            ' AP'
        )}
        <SkillInfo skill={usedSkill(s, r)} extra={unitName(s, r.side)} />
        <p>
          {late
            ? 'The attack has resolved. A late Defend has no effect.'
            : `${r.degrees < 0 ? 'Miss' : 'Incoming'} · ${r.degrees} degrees${r.critical ? ' (Critical)' : ''}. ${r.degrees <= 0 ? 'No Damage expected. Pass to keep AP.' : 'Defend to oppose or pass to keep AP.'}`}
        </p>
        <SkillInfo
          skill={skillOf(s, source, 'defend')}
          extra={'Roll at ' + adjustedTotal(s, source, skillOf(s, source, 'defend'))}
        />
        <div className="pair">
          {allowed('free-defend') && (
            <button className={late ? '' : 'gold'} onClick={() => send('free-defend')}>
              {late ? 'Late Defend' : 'Defend'} · Free
            </button>
          )}
          {paidDefense && (
            <button className={late ? '' : 'gold'} onClick={() => send(paidDefense)}>
              <Pixel id="shield" />
              {late ? 'Late Defend' : 'Defend'} · 1 AP
            </button>
          )}
          <button className={late ? 'gold' : ''} onClick={() => send('pass')}>
            {late ? 'Continue' : 'Pass'}
          </button>
        </div>
      </>
    )
  }
  if (s.phase === 'defeat')
    return (
      <>
        {title('Death or Consequence', 'Defeated')}
        <FlawInfo flaw={flawsFor(s)[s.offer!]} />
        <div className="pair">
          <button onClick={() => open('death')}>Death</button>
          <button className="gold" onClick={() => send('accept')}>
            Accept Flaw
          </button>
        </div>
      </>
    )
  if (['survived', 'won', 'dead'].includes(s.phase))
    return (
      <>
        {title(
          s.phase === 'won' ? 'Victory!' : s.phase === 'dead' ? 'Run Ended' : 'Rowan Survived',
          'Duel Complete'
        )}
        {s.phase === 'survived' ? (
          <Build s={s} />
        ) : (
          <p>
            {s.phase === 'won'
              ? 'The causeway falls quiet. Rowan has defeated the Lantern Frog.'
              : 'The marsh bells toll for Rowan.'}
          </p>
        )}
        <button className="gold" onClick={() => open('restart')}>
          New Duel
        </button>
      </>
    )
  const actor = getActor(s, source)
  const actions = generated ? actionsOf(generated) : kit ? [kit.attack] : [skills.strike, skills.fire]
  return (
    <>
      <div className="title command-title">
        <div className="portrait">
          <Face id={source} size={170} />
        </div>
        {unitName(s, source)}
        <div className="range-caption">Distance {distanceTo(selected)}</div>
        <button
          ref={targetButton}
          className={'target' + (selected === 1 ? '' : ' friendly')}
          aria-haspopup="dialog"
          onClick={() => pick(true)}
        >
          <Face id={selected} size={24} />
          Target · {selected === source ? 'Self' : unitName(s, selected)} <Glyph id="down" />
        </button>
      </div>
      {picking && (
        <Modal title="Choose Target" close={closePicker}>
          <div className="targets">
            {targets.map((id) => {
              const u = getActor(s, id)
              return (
                <button
                  key={id}
                  aria-pressed={id === selected}
                  onClick={() => {
                    target(id)
                    closePicker()
                  }}
                >
                  <Face id={id} size={38} />
                  <span>
                    {unitName(s, id)}
                    <small>
                      {id === source ? 'Self' : id === 1 ? 'Enemy' : 'Ally'} · Zone {romans[u.zone]}
                      {defeated(u) ? ' · Defeated' : ''}
                    </small>
                  </span>
                  <span>Distance {distanceTo(id)}</span>
                </button>
              )
            })}
          </div>
          <p>
            Choose who {unitName(s, source)} aims at. Range and AP determine which attacks are available.
          </p>
        </Modal>
      )}
      <Conditions s={s} id={source} />
      <div className="skill-orders" aria-label="Action Skills">
        {actions.map((k, i) => {
          const self = k.list.includes('Self')
          const to = self ? source : selected
          const cmd = generated
            ? command(i, to)
            : k === skills.strike || kit?.attackId === 'strike'
              ? attack
              : fire
          const blocked = generated ? restriction(s, source, i, to) : undefined
          const why = !points
            ? 'No AP'
            : (blocked ??
              (!cmd ? (k.range.length === 1 && k.range[0] === 0 ? 'Same Zone' : 'Out of Range') : ''))
          const value = adjustedTotal(s, source, k, to)
          const charges = k.list.find((t) => t.endsWith(' Charges'))
          const left = charges ? parseInt(charges) - (actor.uses[i]?.count ?? 0) : null
          const meta = [
            left !== null ? left + ' left' : '',
            value !== k.total ? 'Roll at ' + value : '',
            why,
          ]
            .filter(Boolean)
            .join(' · ')
          return (
            <div key={k.name} className="skill-order">
              <SkillInfo skill={k} extra={meta} />
              <button
                className={generated ? 'cast' : 'execute'}
                disabled={!cmd}
                aria-label={'Use ' + k.name + ' · 1 AP'}
                aria-keyshortcuts={generated ? String(i + 1) : undefined}
                onClick={() => send(cmd!)}
              >
                Use
                <small>1 AP</small>
              </button>
            </div>
          )
        })}
      </div>
      <div className="actions quick">
        {kit && body && (body.anchored || body.stationary) ? (
          <div className="move fixed">
            <Pixel id="anchor" />
            {body.anchored ? 'Anchored' : 'Stationary'}
            <small>{body.anchored ? 'With Rowan' : 'Cannot Move'}</small>
          </div>
        ) : (
          <div className="move">
            <div>
              <button aria-label="Move Left" disabled={!left} onClick={() => send(left!)}>
                <Glyph id="left" />
              </button>
              <Pixel id="boot" />
              <button aria-label="Move Right" disabled={!right} onClick={() => send(right!)}>
                <Glyph id="right" />
              </button>
            </div>
            <span>
              Move<small>1 AP</small>
            </span>
          </div>
        )}
        <button className="action" onClick={() => send('end')}>
          <Pixel id="flag" />
          End Turn<small>Keep {Math.min(retention(a), a.ap)} AP</small>
        </button>
      </div>
    </>
  )
}
function App({ initial, blocked }: { initial: State; blocked: boolean }) {
  const [region, setRegion] = useState<Region>(() => {
    try {
      const saved = localStorage.getItem('crawl-battlefield')
      if (saved && Object.hasOwn(regions, saved)) return saved as Region
    } catch {
      /* preferences are optional */
    }
    return 'bellwater'
  })
  const [s, set] = useState(initial),
    [zone, select] = useState(2),
    [modal, open] = useState<DialogName | null>(null)
  const [seed, input] = useState(String(initial.seed)),
    [audio, toggle] = useState(true)
  const [saved, recordSave] = useState<State | null>()
  const [warning, warn] = useState(blocked ? 'Unable to load save. Playing without autosave.' : '')
  const [message, msg] = useState(''),
    [update, ready] = useState<ServiceWorker | null>(null)
  const cpu = controller(s) === 1
  const [focus, choose] = useState<Unit>(0)
  const [preferred, payFrom] = useState<Pool>('own')
  const source =
    s.phase === 'turn' &&
    !cpu &&
    typeof focus === 'string' &&
    present(s, focus) &&
    !defeated(getActor(s, focus))
      ? focus
      : decidingUnit(s)
  const available = pools(s, source)
  const pool = available.includes(preferred) ? preferred : available[0]
  const payer =
    typeof source === 'string' && (pool === 'shared' || (!pool && !bodyOf(s, source).autonomous))
      ? 0
      : source
  function send(cmd: Command) {
    const next = step(s, cmd)
    const summon = summons(s).find((x) => x.cmd === cmd)
    if (cmd === 'end' || s.phase === 'deploy') {
      choose(0)
      payFrom('own')
    }
    if (summon && s.phase === 'turn') {
      if (next.party[summon.id]!.deployed) choose(summon.id)
      else if (focus === summon.id) choose(0)
    }
    const events = next.events.slice(s.events.length)
    const cast = events.find((e) => e.attack)?.attack
    if (audio)
      chime(
        cmd.startsWith('summon')
          ? [523, 784, 1046]
          : cmd.startsWith('withdraw')
            ? [1046, 784, 523]
            : next.phase === 'won'
              ? [392, 493, 587, 784]
              : next.phase === 'defeat'
                ? [293, 220, 146]
                : events.some((e) => e.kind === 'hit')
                  ? [160, 90]
                  : cmd.endsWith('defend')
                    ? [659, 988]
                    : cast && s.builds
                      ? [330, 440 + Object.keys(elements).indexOf(cast.damage) * 44]
                      : cmd.toLowerCase().endsWith('fire')
                        ? [293, 587]
                        : cmd === 'end'
                          ? [330, 247]
                          : [440, 554]
      )
    set(next)
  }
  useEffect(() => {
    if (blocked) return
    saveRun(s)
      .then(() => recordSave(s))
      .catch(() => {
        recordSave(null)
        warn('Autosave unavailable. Export your duel from the restart menu.')
      })
  }, [s, blocked])
  useEffect(() => {
    if (!cpu || modal) return
    const timer = setTimeout(
      () => send(ai(s)),
      s.phase === 'deploy' ? 260 : s.phase === 'late' ? 350 : 850
    )
    return () => clearTimeout(timer)
  }, [s, modal])
  useEffect(() => {
    if (location.protocol === 'file:' || !import.meta.env.PROD || !('serviceWorker' in navigator)) return
    navigator.serviceWorker
      .register(import.meta.env.BASE_URL + 'sw.js')
      .then((reg) => {
        if (reg.waiting) ready(reg.waiting)
        reg.onupdatefound = () => {
          const w = reg.installing!
          w.onstatechange = () => {
            if (w.state === 'installed' && navigator.serviceWorker.controller) ready(w)
          }
        }
      })
      .catch(() => warn('Offline caching unavailable in this browser.'))
  }, [])
  function reset(next: State) {
    set(next)
    choose(0)
    payFrom('own')
    input(String(next.seed))
    select(2)
    open(null)
    msg('')
  }
  const artSeed = s.builds && s.seed
  const appearances = useMemo(() => castArt(artSeed), [artSeed])
  const locked = s.phase === 'defeat'
  const valid = /^\d+$/.test(seed) && Number(seed) <= 4294967295
  return (
    <Portraits.Provider value={appearances}>
      <main
        data-region={region}
        onPointerDown={() => {
          if (audio) unlock()
        }}
        onKeyDown={() => {
          if (audio) unlock()
        }}
      >
        <nav>
          <div className="brand">
            <Pixel id="flag" />
            <h1>
              MUTTS <em>CRAWL</em>
            </h1>
          </div>
          <div className="location">
            <Pixel id="pin" />
            {regions[region]}
          </div>
          <div className="tools">
            <button
              title={audio ? 'Mute Sound' : 'Enable Sound'}
              aria-label={audio ? 'Mute Sound' : 'Enable Sound'}
              onClick={() => {
                if (!audio) {
                  unlock()
                  chime([440, 660])
                }
                toggle(!audio)
              }}
            >
              <Pixel id="sound" />
              {!audio && <i className="muted" />}
            </button>
            <button title="Field Guide" aria-label="Field Guide" onClick={() => open('book')}>
              <Pixel id="book" />
            </button>
            <button
              title="Restart and Saves"
              aria-label="Restart and Saves"
              onClick={() => open('restart')}
            >
              <Pixel id="restart" />
            </button>
          </div>
        </nav>
        <Stage
          key={region}
          region={region}
          s={s}
          inspect={open}
          source={source}
          zone={zone}
          select={select}
        />
        <Party
          open={open}
          s={s}
          send={send}
          source={source}
          choose={choose}
          payer={payer}
          payFrom={payFrom}
        />
        <div className="deck">
          <section className="controls panel" aria-label="Combat controls" aria-live="polite">
            <Controls
              source={source}
              payer={payer}
              key={s.phase + s.turn + source + onField(s).join()}
              s={s}
              zone={zone}
              select={select}
              send={send}
              open={open}
            />
          </section>
          <Log s={s} expand={() => open('log')} />
        </div>
        <footer>
          <span>
            <i
              className="diamond"
              title={
                blocked || saved === null
                  ? 'Autosave Unavailable'
                  : saved === s
                    ? 'Saved Locally'
                    : 'Saving Duel'
              }
            />{' '}
            <button onClick={() => open('sheet')}>Duel Skills</button>
          </span>
          <div className="crest">◇</div>
          <button onClick={() => open('restart')}>Seed {s.seed}</button>
        </footer>
        {warning && <p role="alert">{warning}</p>}
        {update && !cpu && !blocked && (
          <button
            onClick={async () => {
              try {
                await saveRun(s)
                navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {
                  once: true,
                })
                update.postMessage('activate')
              } catch {
                warn('Save failed. Update postponed.')
              }
            }}
          >
            Save & Update
          </button>
        )}
        {modal && (
          <Modal
            key={modal}
            title={
              typeof modal === 'number'
                ? 'Combat Zone ' + romans[modal]
                : {
                    draft: 'Roll Builds',
                    sheet: 'Duel Builds',
                    book: 'Field Guide',
                    log: 'Battle Log',
                    restart: 'Duel Setup',
                    death: 'End This Run?',
                  }[modal]
            }
            close={() => {
              input(String(s.seed))
              open(null)
              msg('')
            }}
          >
            {typeof modal === 'number' ? (
              <ZoneDetails zone={modal} s={s} />
            ) : modal === 'draft' ? (
              <Draft initial={s} initialSeed={seed} reset={reset} />
            ) : modal === 'sheet' ? (
              <Build s={s} />
            ) : modal === 'book' ? (
              <Rules s={s} />
            ) : modal === 'log' ? (
              <Log full s={s} />
            ) : modal === 'death' ? (
              <>
                <p>Rowan will die and the run will end. This choice is final.</p>
                <div className="pair">
                  <button onClick={() => open(null)}>Go Back</button>
                  <button
                    className="gold"
                    onClick={() => {
                      send('death')
                      open(null)
                    }}
                  >
                    Confirm Death
                  </button>
                </div>
              </>
            ) : (
              <>
                {locked ? (
                  <p>Resolve Death or Consequence before changing duels.</p>
                ) : (
                  <>
                    <p>
                      Start Duel uses the first build for this seed. Roll Builds lets you inspect three
                      builds before replacing your save.
                    </p>
                    <label>
                      Seed{' '}
                      <input
                        type="text"
                        inputMode="numeric"
                        value={seed}
                        onChange={(e) => input(e.target.value)}
                      />
                    </label>
                    <div className="pair">
                      <button
                        onClick={() => input(String(crypto.getRandomValues(new Uint32Array(1))[0]))}
                      >
                        Random Seed
                      </button>
                      <button
                        className="gold"
                        disabled={!valid}
                        onClick={() => reset(start(Number(seed)))}
                      >
                        Start Duel
                      </button>
                    </div>
                    <button className="new-build" onClick={() => open('draft')}>
                      <Pixel id="dice" />
                      Roll Builds
                    </button>
                    {!valid && <p>Use a whole number from 0 to 4294967295.</p>}
                  </>
                )}
                <label className="battlefield">
                  Battlefield
                  <select
                    aria-label="Battlefield"
                    value={region}
                    onChange={(e) => {
                      const choice = e.target.value as Region
                      setRegion(choice)
                      try {
                        localStorage.setItem('crawl-battlefield', choice)
                      } catch {
                        /* still available for this session */
                      }
                    }}
                  >
                    {Object.entries(regions).map(([id, title]) => (
                      <option key={id} value={id}>
                        {title}
                      </option>
                    ))}
                  </select>
                </label>
                <h3>Local Save</h3>
                <p>Progress saves on this device. Importing a duel replaces the current one.</p>
                <div className="pair">
                  <button
                    onClick={() => {
                      const a = document.createElement('a')
                      a.href = URL.createObjectURL(
                        new Blob([serialize(s)], { type: 'application/json' })
                      )
                      a.download = 'bellwater-' + s.seed + '.json'
                      a.click()
                      setTimeout(() => URL.revokeObjectURL(a.href), 2000)
                    }}
                  >
                    Export Duel
                  </button>
                  {!locked && (
                    <label className="file">
                      Import Duel
                      <input
                        type="file"
                        accept=".json"
                        onChange={async (e) => {
                          const f = e.target.files?.[0]
                          if (!f) return
                          try {
                            if (f.size > 250000) throw Error()
                            const next = readSave(await f.text())
                            if (confirm('Replace the current duel?')) reset(next)
                          } catch {
                            msg('Invalid or incompatible duel. Current save unchanged.')
                          }
                        }}
                      />
                    </label>
                  )}
                </div>
                {message && <p role="alert">{message}</p>}
                <Build s={s} />
              </>
            )}
          </Modal>
        )}
      </main>
    </Portraits.Provider>
  )
}
const root = createRoot(document.getElementById('root')!)
artReady
  .then(() =>
    loadRun()
      .then((saved) => root.render(<App initial={saved ?? start(7)} blocked={false} />))
      .catch(() => root.render(<App initial={start(7)} blocked />))
  )
  .catch(() => root.render(<p role="alert">Unable to load battle art. Reload to try again.</p>))
