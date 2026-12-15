import { JourneyView } from './journey/View.tsx'
import { active, nameOf } from './rules/conditions.ts'
import { Modal, Glyph } from './Modal.tsx'
import { Encounters } from './encounters/Encounters.tsx'
import { Reference } from './Reference.tsx'
import { createContext, useContext, useMemo, useState, useEffect, useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-10/latin-400.css'
import '@fontsource/nunito-sans/latin-700.css'
import './style.css'
import './bellwater.css'
import { Field, romans } from './Field.tsx'
import { describe, describeIndependent } from './descriptions.ts'
import { conditions } from './rules/library.ts'
import { castArt } from './creatures.ts'
import { Pixel } from './Pixel.tsx'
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
  damageRatio,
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
function damageLabel(a: State['actors'][number]) {
  return 'Damage Value ' + a.damage + ' / Defeat Threshold ' + threshold(a)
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
                  {defeated(a) ? 'Defeated' : shared ? 'Shares AP' : a.ap + ' AP'} · {damageLabel(a)}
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

function Log({ s }: { s: State }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight
  }, [s])
  return (
    <div className="log">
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
            out = defeated(u)
          const mode = u.mode > 0 ? ' · ADV' : u.mode < 0 ? ' · DIS' : ''
          const status = c.removed ? 'Removed' : !c.deployed ? 'Withdrawn' : out ? 'Defeated' : null
          const zoneLabel = status ?? 'Zone ' + romans[u.zone] + mode
          const balance = bodyOf(s, id).autonomous ? u.ap + ' own AP' : 'Shares AP'
          return (
            <button
              key={id}
              aria-label={'Command ' + kit.name}
              aria-description={zoneLabel + ', ' + damageLabel(u) + '. ' + balance}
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
              <span className="damage" title={damageLabel(u)}>
                Damage {damageRatio(u)}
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
  const [reading, read] = useState<ReactNode>(null)
  return (
    <div className="draft">
      <div className="seed-row">
        <label>
          Seed{' '}
          <input
            aria-label="Build Seed"
            inputMode="numeric"
            value={seed}
            maxLength={10}
            onChange={(e) => setSeed(e.target.value)}
          />
        </label>
        <button onClick={() => setSeed(String(crypto.getRandomValues(new Uint32Array(1))[0]))}>
          Reroll
        </button>
      </div>
      {g ? (
        <Portraits.Provider value={castArt(Number(seed))}>
          <div className="rolls">
            {options.map((o) => {
              const r = o.rowan
              const skills = [...rolledSkills(r), ...(r.passive ? [r.passive] : [])]
              return (
                <section key={o.choice} className="roll">
                  <h3>
                    Build {o.choice + 1}
                    <small>600 BP</small>
                  </h3>
                  <div>
                    Health {r.health}　◆　Stamina {r.stamina}
                  </div>
                  {skills.map((k) => (
                    <button
                      key={k.name}
                      className="entry"
                      aria-label={k.name}
                      onClick={() =>
                        read(
                          <>
                            <SkillInfo skill={k} extra={k.bp + ' BP'} />
                            <p>{describe(k)}</p>
                          </>
                        )
                      }
                    >
                      {k.name}
                    </button>
                  ))}
                  {(Object.keys(o.allies) as IndependentId[]).map((id) => {
                    const c = o.allies[id]!
                    return (
                      <button
                        key={id}
                        className="entry"
                        aria-label={independents[id].name}
                        onClick={() =>
                          read(
                            <>
                              <IndependentInfo name={independents[id].name} body={c} />
                              <p>{describeIndependent(c.list, c.health)}</p>
                              <SkillRows kit={c} />
                              {c.flaws && <BuildFlaws flaws={c.flaws} />}
                            </>
                          )
                        }
                      >
                        {independents[id].name}
                      </button>
                    )
                  })}
                  <button
                    className="gold"
                    aria-pressed={o.choice === choice}
                    onClick={() => {
                      select(o.choice)
                      requestAnimationFrame(() =>
                        document.getElementById('preview')?.scrollIntoView({ block: 'start' })
                      )
                    }}
                  >
                    Select Build {o.choice + 1}
                  </button>
                </section>
              )
            })}
          </div>
          {reading && (
            <Modal title="Skill Details" close={() => read(null)}>
              {reading}
            </Modal>
          )}
          <div id="preview">
            <BuildSheet g={g} />
          </div>
          <div className="confirm-draft">
            Build {choice + 1} replaces this duel
            <button className="gold" onClick={() => reset(start(Number(seed), choice))}>
              Use Build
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
          Failure. The bar fills as Damage accumulates. The numbers show Damage Value / Defeat Threshold.
          Defeat Threshold = Health × 3. Choose Death or a lasting Flaw to end this sandbox duel.
        </p>
      </details>
      <details>
        <summary>Independent Skills</summary>
        <p>
          Each new Independent Skill costs 100 BP. Its own 100 Flaw Points fund its first Skill. They
          deploy with Rowan unless a Tag such as [Summon] gives a choice. Choose Acting in the side panel
          to act on Rowan’s turn. End Turn ends the shared turn. Only targets with [Defend] can use it
          here. Choose whose AP to spend before rolling when both pools are available. Independent Skills
          cannot spend each other’s AP. If several are Defeated, choose the order of their Health rolls.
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
          Use 1–5 to select a zone and Enter to deploy. A and D move. Number keys select generated
          Actions in list order. Press Use to declare a Skill. In fixed duels S uses Strike or Bell Bash,
          F casts the selected fighter’s fire Skill. E ends the turn. R uses the offered Reaction, P
          passes. Tab and Enter also work on every button. Escape closes dialogs.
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
type DialogName =
  'status' | 'menu' | 'party' | number | 'draft' | 'sheet' | 'book' | 'restart' | 'log' | 'death'
function Controls({
  s,
  source,
  payer,
  zone,
  send,
  open,
  select,
  aim,
  target,
  index,
  pickAction,
}: {
  aim: Unit
  target: (id: Unit) => void
  index: number
  pickAction: (i: number) => void
  s: State
  source: Unit
  payer: Unit
  zone: number
  send: (cmd: Command) => void
  open: (d: DialogName) => void
  select: (z: number) => void
}) {
  const [moving, move] = useState(false),
    [listing, list] = useState(false),
    [reading, detail] = useState(false)
  const [picking, pick] = useState(false)

  const deployButton = useRef<HTMLButtonElement>(null)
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
  const actions = generated ? actionsOf(generated) : kit ? [kit.attack] : [skills.strike, skills.fire]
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
  useLayoutEffect(() => {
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
        deployButton.current?.focus({ preventScroll: true })
        return
      }
      if (e.key === 'Enter' && (e.target as HTMLElement).closest('button,summary,a')) return
      if (generated && s.phase === 'turn' && /^[1-9]$/.test(e.key)) {
        const index = Number(e.key) - 1
        if (actions[index]) pickAction(index)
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
          <button
            ref={deployButton}
            className="gold"
            onClick={() => send(zoneCmd(zone as (typeof zones)[number]))}
          >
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
              ? 'The battlefield falls quiet. Rowan has defeated the Lantern Frog.'
              : 'The marsh bells toll for Rowan.'}
          </p>
        )}
        <button className="gold" onClick={() => open('restart')}>
          New Duel
        </button>
      </>
    )
  const actor = getActor(s, source)
  const k = actions[index]
  const to = k.list.includes('Self') ? source : selected
  const cmd = generated
    ? command(index, to)
    : command(kit?.attackId ?? (k === skills.strike ? 'strike' : 'fire'), to)
  const value = adjustedTotal(s, source, k, to)
  const charges = k.list.find((t) => t.endsWith(' Charges'))
  const why = !points
    ? 'No AP'
    : (generated && restriction(s, source, index, to)) || (!cmd ? 'Out of Range' : '')
  const cycle = (by: number) => pickAction((index + by + actions.length) % actions.length)
  const fixed = body?.stationary || body?.anchored
  const card = (id: Unit, isTarget: boolean) => {
    const u = getActor(s, id),
      max = threshold(u),
      count = active(u.conditions).length
    const who = unitName(s, id)
    const hasParty = partyIds(s).length > 0
    const action = isTarget ? 'Choose Target' : hasParty ? 'Command Units' : 'Banes and Boons'
    return (
      <div className="entry-card">
        <button
          aria-label={'Inspect ' + who + ' Status'}
          aria-description={damageLabel(u)}
          title={damageLabel(u)}
          className="vitals"
          onClick={() => open('status')}
        >
          <Face id={id} />
          <span>
            <span className="unit-name">{who}</span>
            <i>
              <i style={{ width: (max ? Math.min(100, (100 * u.damage) / max) : 0) + '%' }} />
            </i>
            <small>
              <span className="damage">Damage {damageRatio(u)}</span>
              {count > 0 && <em title="Active Banes and Boons">{count}◆</em>}
            </small>
          </span>
        </button>
        <div className="focus-row">
          <button
            className="unit-action"
            ref={isTarget ? targetButton : undefined}
            aria-label={action}
            title={action}
            onClick={() => (isTarget ? pick(true) : open(hasParty ? 'party' : 'status'))}
          >
            {isTarget ? 'Target' : 'Acting'} ▸
          </button>
          <b>
            {isTarget ? '' : payer !== source ? 'Rowan ' : ''}◆ {isTarget ? u.ap : points} AP
          </b>
        </div>
      </div>
    )
  }
  return (
    <div className="turn-page">
      {card(source, false)}
      {card(to, true)}
      <div className="turn-skill">
        <div className="skill-switch">
          <button aria-label="Previous Skill" disabled={actions.length < 2} onClick={() => cycle(-1)}>
            ◂
          </button>
          <button className="skill-title" aria-label="Action Skills" onClick={() => list(true)}>
            {k.name}
          </button>
          <button aria-label="Next Skill" disabled={actions.length < 2} onClick={() => cycle(1)}>
            ▸
          </button>
        </div>
        <div className="current-skill">
          <button aria-label={'Inspect ' + k.name} onClick={() => detail(true)}>
            {value !== k.total ? 'Total ' + k.total + ' → ' + value : 'Skill Total ' + value}
            {charges ? ' · ' + (parseInt(charges) - (actor.uses[index]?.count ?? 0)) + ' left' : ''}
            {actor.mode ? (actor.mode > 0 ? ' · ADV' : ' · DIS') : ''}
          </button>
          <TagLine list={k.list} />
          <p className="portrait-summary">{describe(k)}</p>
        </div>
      </div>
      <button
        className="gold use"
        aria-label={'Use ' + k.name + ' · 1 AP'}
        disabled={!cmd}
        onClick={() => send(cmd!)}
      >
        {why || 'Use  ·  1 AP'}
      </button>
      <div className="pair">
        <button onClick={() => move(true)} disabled={!left && !right}>
          {fixed ? (body?.anchored ? 'Anchored' : 'Stationary') : 'Move'}
        </button>
        <button title={'Keep ' + Math.min(retention(a), a.ap) + ' AP'} onClick={() => send('end')}>
          End Turn
        </button>
      </div>
      {moving && (
        <Modal title="Move · 1 AP" close={() => move(false)}>
          <p>
            {unitName(s, source)} · Combat Zone {romans[actor.zone]}
          </p>
          <div className="pair">
            {([left, right] as const).map((dir, i) => (
              <button
                aria-label={i ? 'Move Right' : 'Move Left'}
                key={i}
                disabled={!dir}
                onClick={() => {
                  move(false)
                  send(dir!)
                }}
              >
                {dir ? 'Zone ' + romans[actor.zone + (i ? 1 : -1)] : '—'}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {picking && (
        <Modal title="Choose Target" close={closePicker}>
          <div className="targets">
            {targets.map((id) => (
              <button
                key={id}
                aria-pressed={id === selected}
                onClick={() => {
                  target(id)
                  closePicker()
                }}
              >
                <Face id={id} />
                {unitName(s, id)} · Zone {romans[getActor(s, id).zone]} · Distance {distanceTo(id)}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {listing && (
        <Modal title="Action Skills" close={() => list(false)}>
          {actions.map((sk, i) => {
            const dest = sk.list.includes('Self') ? source : selected
            const total = adjustedTotal(s, source, sk, dest)
            return (
              <div className="skill-pick" key={i}>
                <SkillInfo skill={sk} extra={total !== sk.total ? 'Roll at ' + total : undefined} />
                <button
                  aria-label={'Select ' + sk.name}
                  aria-pressed={i === index}
                  onClick={() => {
                    pickAction(i)
                    list(false)
                  }}
                >
                  Select
                </button>
              </div>
            )
          })}
          <button
            onClick={() => {
              list(false)
              open('sheet')
            }}
          >
            All Skills
          </button>
        </Modal>
      )}
      {reading && (
        <Modal title={k.name} close={() => detail(false)}>
          <SkillInfo skill={k} extra={k.bp + ' BP'} />
          <p>{describe(k)}</p>
          <p>
            Roll at {value} · {unitName(s, to)}
            {why && ' · ' + why}
          </p>
        </Modal>
      )}
    </div>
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
  const [route, showEncounters] = useState(location.hash)
  const explore = route === '#encounters' || route === '#journey'
  const Mode = route === '#journey' ? JourneyView : Encounters
  useEffect(() => {
    const navigate = () => showEncounters(location.hash)
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  const [s, set] = useState(initial),
    [zone, select] = useState(initial.actors[1].zone === 2 ? 3 : 2),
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
  const [aim, target] = useState<Unit>(1)
  const [selection, change] = useState<{ owner: Unit; index: number }>({ owner: 0, index: 0 })
  const kit = generatedKit(s, source)
  const list = kit ? actionsOf(kit) : []
  const index =
    selection.owner === source && (list[selection.index] || (!kit && typeof source === 'number'))
      ? selection.index
      : 0
  const selected = typeof aim === 'string' && !present(s, aim) ? 1 : aim
  const focusTarget = list[index]?.list.includes('Self') ? source : selected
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
    if (next.phase === 'deploy' && next.actors[1].zone === zone) select(zone === 2 ? 3 : 2)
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
    if (!cpu || modal || explore) return
    const timer = setTimeout(
      () => send(ai(s)),
      s.phase === 'deploy' ? 260 : s.phase === 'late' ? 350 : 850
    )
    return () => clearTimeout(timer)
  }, [s, modal, explore])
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
    target(1)
    change({ owner: 0, index: 0 })
    choose(0)
    payFrom('own')
    input(String(next.seed))
    select(next.actors[1].zone === 2 ? 3 : 2)
    open(null)
    msg('')
  }
  function changeRegion(choice: Region) {
    setRegion(choice)
    try {
      localStorage.setItem('crawl-battlefield', choice)
    } catch {
      /* still available for this session */
    }
  }
  function activateUpdate() {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true })
    update?.postMessage('activate')
  }
  const artSeed = s.builds && s.seed
  const appearances = useMemo(() => castArt(artSeed), [artSeed])
  if (explore)
    return (
      <Mode
        exit={() => {
          location.hash = ''
          open(null)
        }}
        region={region}
        scene={changeRegion}
        update={update && !blocked && saved === s ? activateUpdate : undefined}
        audio={audio}
        toggle={toggle}
      />
    )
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
        <Field
          s={s}
          zone={zone}
          select={select}
          inspect={open}
          source={source}
          region={region}
          aim={focusTarget}
          target={target}
          log={() => open('log')}
        />
        <aside aria-label="Combat controls" data-phase={cpu ? 'waiting' : s.phase}>
          <div className="top">
            <button aria-label="Battle Log" onClick={() => open('log')}>
              <Pixel id="scroll" />
              Round {s.round}
            </button>
            <i
              className="saved"
              title={
                blocked || saved === null
                  ? 'Autosave Unavailable'
                  : saved === s
                    ? 'Saved Locally'
                    : 'Saving Duel'
              }
            />
            <button aria-label="Menu" onClick={() => open('menu')}>
              ☰
            </button>
          </div>
          <div className="page" key={s.phase + s.turn + source + onField(s).join()}>
            {!cpu && s.phase === 'deploy' && (
              <>
                <div className="deploy-face">
                  <Face id={0} />
                  <button
                    className="gold"
                    onClick={() => {
                      location.hash = 'encounters'
                    }}
                  >
                    Encounters
                  </button>
                </div>
                <Party
                  open={open}
                  s={s}
                  send={send}
                  source={source}
                  choose={choose}
                  payer={payer}
                  payFrom={payFrom}
                />
              </>
            )}
            {!cpu && typeof source === 'string' && ['react', 'late'].includes(s.phase) && (
              <button onClick={() => open('party')}>Spend From {unitName(s, payer)}</button>
            )}
            <Controls
              s={s}
              source={source}
              payer={payer}
              open={open}
              zone={zone}
              select={select}
              send={send}
              aim={selected}
              target={target}
              index={index}
              pickAction={(i) => change({ owner: source, index: i })}
            />
          </div>
        </aside>
        {warning && <p role="alert">{warning}</p>}
        {update && !cpu && !blocked && (
          <button
            onClick={async () => {
              try {
                await saveRun(s)
                activateUpdate()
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
                    status: 'Banes and Boons',
                    menu: 'Field Journal',
                    party: 'Independent Skills',
                    draft: 'Rolled Builds',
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
            {modal === 'menu' ? (
              <div className="menu">
                <p>
                  {regions[region]} · Seed {s.seed}
                </p>
                <button
                  className="gold"
                  onClick={() => {
                    location.hash = 'encounters'
                  }}
                >
                  Encounters
                </button>
                <button className="gold" onClick={() => (location.hash = 'journey')}>
                  Journey
                </button>
                <button onClick={() => open('sheet')}>Duel Skills</button>
                <button onClick={() => open('status')}>Banes and Boons</button>
                {partyIds(s).length > 0 && s.phase !== 'deploy' && (
                  <button onClick={() => open('party')}>Independent Skills</button>
                )}
                <button onClick={() => open('log')}>Battle Log</button>
                <button onClick={() => open('book')}>Field Guide</button>
                <button
                  onClick={() => {
                    if (!audio) {
                      unlock()
                      chime([440, 660])
                    }
                    toggle(!audio)
                  }}
                >
                  {audio ? 'Mute Sound' : 'Enable Sound'}
                </button>
                <button className="gold" onClick={() => open('restart')}>
                  Restart and Saves
                </button>
              </div>
            ) : modal === 'party' ? (
              <Party
                s={s}
                open={open}
                source={source}
                payer={payer}
                choose={(id) => {
                  choose(id)
                  open(null)
                }}
                send={(cmd) => {
                  send(cmd)
                  open(null)
                }}
                payFrom={(pool) => {
                  payFrom(pool)
                  open(null)
                }}
              />
            ) : modal === 'status' ? (
              <>
                {([0, ...onField(s), 1] as Unit[]).map((id) => {
                  const u = getActor(s, id),
                    effects = active(u.conditions)
                  return (
                    <section key={id}>
                      <h3>
                        <Face id={id} />
                        {unitName(s, id)} · {u.ap} AP
                      </h3>
                      <p>
                        {damageLabel(u)}
                        {u.mode
                          ? ' · ' + (u.mode > 0 ? 'Advantage' : 'Disadvantage') + ' on next roll'
                          : ''}
                      </p>
                      {effects.length === 0 && <p>No active Banes or Boons.</p>}
                      {effects.map((c, i) => {
                        const rule = conditions.find((r) => r.kind === c.kind && r.label === c.label)
                        return (
                          <details key={i}>
                            <summary>
                              {c.kind} · {nameOf(c)} · Magnitude {c.magnitude}
                              {c.static ? ' (Static)' : ''}
                            </summary>
                            <p>{rule?.ruleText.replace(/\bX\b/g, () => c.x ?? 'X')}</p>
                          </details>
                        )
                      })}
                    </section>
                  )
                })}
              </>
            ) : typeof modal === 'number' ? (
              <ZoneDetails zone={modal} s={s} />
            ) : modal === 'draft' ? (
              <Draft initial={s} initialSeed={seed} reset={reset} />
            ) : modal === 'sheet' ? (
              <Build s={s} />
            ) : modal === 'book' ? (
              <Rules s={s} />
            ) : modal === 'log' ? (
              <Log s={s} />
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
                      changeRegion(e.target.value as Region)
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
