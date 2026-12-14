import { useMemo, useState, useEffect, useRef } from 'react'
import type { ReactNode, ButtonHTMLAttributes } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-10/latin-400.css'
import '@fontsource/nunito-sans/latin-700.css'
import './style.css'
import { mount, type Frame } from './scene.ts'
import { sprite, artReady, type Icon } from './art.ts'
import {
  start,
  step,
  controller,
  legal,
  ai,
  threshold,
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
import { choices, generate, price, type Builds, type Choice, type Loadout } from './generation.ts'
import { elements, glyphs } from './bellwater.ts'
import { skills, names, type Skill } from './skills.ts'
import { companions, roster, independentTags, sandboxBudget, type CompanionId } from './independent.ts'
import { tags } from './catalog.ts'
import { loadRun, saveRun, serialize, readSave } from './storage.ts'
import { unlock, chime } from './sound.ts'

const icons = new Map<Icon, string>()
function Pixel({ id, size = 26 }: { id: Icon; size?: number }) {
  if (!icons.has(id)) icons.set(id, sprite(id).toDataURL())
  return <img src={icons.get(id)} width={size} aria-hidden="true" alt="" draggable={false} />
}
const paths = {
  sound: 'M3 9H6L11 5V19L6 15H3Z M15 9Q18 12 15 15 M18 6Q24 12 18 18',
  mute: 'M3 9H6L11 5V19L6 15H3Z M16 10L21 15 M21 10L16 15',
  book: 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  restart: 'M4 11A8 8 0 1 1 6 17 M4 4V11H11',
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
      <div className="stats">
        <div className="name">
          {names[i]} {a.mode !== 0 && <span title="Next Skill Roll">{a.mode > 0 ? 'ADV' : 'DIS'}</span>}
        </div>
        <div className="life" title={`Damage Value ${a.damage} / Defeat Threshold ${max}`}>
          <Pixel id="heart" size={16} />
          <div
            className="meter"
            role="meter"
            aria-label="Damage remaining until Defeat"
            aria-valuenow={max - a.damage}
            aria-valuemin={0}
            aria-valuemax={max}
          >
            <div style={{ width: 100 - (a.damage / max) * 100 + '%' }} />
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
              <Pixel id={id === 0 ? 'rowan' : id === 1 ? 'frog' : id} size={62} />
              <div>
                <strong>{unitName(s, id)}</strong> ·{' '}
                {id === 1 ? 'Enemy' : id === 0 ? 'Player' : 'Independent'}
                <p>
                  {a.damage >= threshold(a) ? 'Defeated' : shared ? 'Shares AP' : a.ap + ' AP'} ·{' '}
                  {threshold(a) - a.damage}/{threshold(a)} remaining
                </p>
              </div>
            </div>
          )
        })}
    </div>
  )
}

function Stage({
  s,
  source,
  zone,
  inspect,
  select,
}: {
  inspect: (n: number) => void
  s: State
  source: Unit
  zone: number
  select: (n: number) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const view = useRef<Frame>({ state: s, preview: zone, source })
  view.current = { state: s, preview: zone, source }
  useEffect(() => mount(root.current!, view), [])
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
              ? 'Enemy turn'
              : s.phase === 'react' || s.phase === 'late'
                ? 'Reaction'
                : s.phase === 'critical' || s.phase === 'loss'
                  ? 'Critical!'
                  : 'Your turn'
  return (
    <section className="stage" aria-label="Bellwater Causeway battlefield">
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
          <Pixel id="scroll" size={24} />
          Battle log
          <button onClick={expand} aria-label="Expand battle log">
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
  if (s.builds && s.phase === 'deploy' && s.turn === 0)
    return (
      <section className="generated-intro">
        <button className="inspect" onClick={() => open('sheet')}>
          <Pixel id="scroll" size={24} />
          <span>
            {s.builds.rowan.theme}
            <small>View Skills · 600 BP</small>
          </span>
          {ids.map((id) => (
            <Pixel id={id} size={30} key={id} />
          ))}
        </button>
        <button onClick={() => open('draft')}>
          <Pixel id="dice" size={23} />
          Roll builds
        </button>
        {summonList.map(({ id, cmd }) => (
          <button key={id} aria-pressed={s.party[id]!.deployed} onClick={() => send(cmd)}>
            {unitName(s, id)} · {s.party[id]!.deployed ? 'Start deployed' : 'Start withdrawn'}
          </button>
        ))}
      </section>
    )
  const { spent, limit } = s.builds ? { spent: 600, limit: 600 } : sandboxBudget(ids)
  if (s.phase === 'deploy' && s.turn === 0)
    return (
      <section className="roster" aria-label="Choose companions">
        <div className="roster-title">
          <span>Choose companions</span>
          <button className="roll-builds" onClick={() => open('draft')}>
            <Pixel id="dice" size={23} />
            Roll builds
          </button>
          <small>
            {spent} / {limit} BP
          </small>
        </div>
        <div className="lineup">
          <button aria-pressed={!ids.length} onClick={() => send('bring:solo')}>
            <Pixel id="rowan" size={36} />
            <span>
              Solo<small>Rowan</small>
            </span>
          </button>
          {roster.map((id) => {
            const k = companions[id]
            return (
              <button
                key={id}
                aria-pressed={!!s.party[id]}
                aria-description={k.description}
                onClick={() => send(`toggle:${id}`)}
              >
                <Pixel id={k.art} size={40} />
                <span>
                  {k.name}
                  <small>{k.kind}</small>
                </span>
              </button>
            )
          })}
        </div>
        {ids.length > 0 && (
          <div className="profile">
            <span>
              {ids.length === 1 ? (
                <>
                  <b>
                    {companions[ids[0]].attack.name} · Health {companions[ids[0]].health}
                  </b>
                  {companions[ids[0]].description}
                </>
              ) : (
                <>
                  <b>{ids.length} companions</b>
                  {ids
                    .map(
                      (id) =>
                        companions[id].name +
                        ' · ' +
                        (companions[id].directed
                          ? 'own AP'
                          : companions[id].autonomous
                            ? 'either pool'
                            : 'Rowan’s AP')
                    )
                    .join('  /  ')}
                </>
              )}
            </span>
            {summonList.map(({ cmd, id }) => (
              <button key={id} aria-pressed={s.party[id]!.deployed} onClick={() => send(cmd)}>
                {ids.length > 1 ? unitName(s, id) + ' · ' : ''}
                {s.party[id]!.deployed ? 'Start deployed' : 'Start withdrawn'}
              </button>
            ))}
          </div>
        )}
      </section>
    )
  if (!ids.length) return null
  const choosing = s.phase === 'turn' && s.turn === 0
  const payment =
    typeof source === 'string' &&
    pools(s, source).length === 2 &&
    (choosing || s.phase === 'react' || s.phase === 'late')
  return (
    <section className={'party' + (ids.length > 1 ? ' group' : '')} aria-label="Party">
      <div className="switch">
        <button
          aria-label="Command Rowan"
          aria-pressed={source === 0}
          disabled={!choosing}
          onClick={() => choose(0)}
        >
          <Pixel id="rowan" size={34} />
          <span>
            Rowan<small>{s.actors[0].ap} AP</small>
          </span>
        </button>
        {ids.map((id) => {
          const c = s.party[id]!,
            kit = companions[id],
            u = c.unit,
            max = threshold(u),
            out = u.damage >= max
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
              <Pixel id={kit.art} size={38} />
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
                <Pixel id="heart" size={15} />
                {max - u.damage}/{max}
              </span>
            </button>
          )
        })}
      </div>
      <div className="party-tools">
        {payment ? (
          <div className="payment">
            Spend from{' '}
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
              {typeof source === 'string'
                ? 'Spend ' + unitName(s, payer) + '’s AP'
                : ids.length === 1
                  ? s.builds
                    ? bodyOf(s, ids[0])
                        .list.map((t) => '[' + t + ']')
                        .join(' ')
                    : companions[ids[0]].description
                  : 'End turn ends the turn for everyone.'}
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
function Sigil({ skill: k }: { skill: Skill }) {
  if (k.reaction) return <Pixel id="shield" size={24} />
  const ink = elements[k.damage]
  return (
    <svg className="sigil" viewBox="0 0 14 14" aria-hidden="true" shapeRendering="crispEdges">
      <path d={glyphs[k.damage]} transform="translate(1 2)" fill={ink.shade} fillRule="evenodd" />
      <path d={glyphs[k.damage]} transform="translate(1 0)" fill={ink.color} fillRule="evenodd" />
    </svg>
  )
}
function SkillRows({ kit }: { kit: Loadout }) {
  return (
    <div className="skill-rows">
      {[...kit.attacks, kit.defend].map((k) => (
        <details key={k.name}>
          <summary>
            <Sigil skill={k} />
            <span>
              {k.name}
              {k.lucky ? ' ★' : ''}
              <small>
                {k.reaction ? 'Reaction · Self' : k.damage + ' · Range ' + k.range.join(', ')}
              </small>
            </span>
            <span className="stat">
              {k.total}
              <small>{k.bp} BP</small>
            </span>
          </summary>
          <p>
            {k.list.map((t) => '[' + t + ']').join(' ')}
            <br />
            {k.bp} BP − {k.bp - k.total} Tag cost = {k.total} Skill Total
          </p>
        </details>
      ))}
    </div>
  )
}
function BuildSheet({ g, s }: { g: Builds; s?: State }) {
  const { rowan, frog, allies } = g
  return (
    <div className="sheet">
      <h3>
        <Pixel id="rowan" size={34} />
        Rowan · {rowan.theme}
        <small>{price(rowan)} BP</small>
      </h3>
      <div>
        Health {rowan.health} · Stamina {rowan.stamina}
      </div>
      <SkillRows kit={rowan} />
      {s && <p>Marked for Improvement · {s.actors[0].marks.join(', ') || 'None'}</p>}
      {s?.flaw !== undefined && <p>{flawText(s, s.flaw)}</p>}
      {(Object.keys(allies) as CompanionId[]).map((id) => {
        const c = allies[id]!
        return (
          <section key={id}>
            <h3>
              <Pixel id={id} size={32} />
              {companions[id].name} · Health {c.health}
              <small>{c.bp + price(c)} BP</small>
            </h3>
            <div className="tagline">
              {c.bp} BP · {c.list.map((t) => '[' + t + ']').join(' ')}
            </div>
            <SkillRows kit={c} />
            {s && <p>Marked for Improvement · {s.party[id]!.unit.marks.join(', ') || 'None'}</p>}
          </section>
        )
      })}
      <p>Flexible Basic · 600 Skill BP + 100 Universal BP</p>
      <details className="opponent">
        <summary>Lantern Frog · {frog.theme}</summary>
        <div>
          Health {frog.health} · Stamina {frog.stamina}
        </div>
        <SkillRows kit={frog} />
        <p>
          Basic Foe · 300 Skill BP + 100 Universal BP. The separate 100 Expertise BP remain unspent in
          combat.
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
            aria-label="Build seed"
            inputMode="numeric"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
          />
        </label>
        <button onClick={() => setSeed(String(crypto.getRandomValues(new Uint32Array(1))[0]))}>
          <Pixel id="dice" size={22} />
          Reroll
        </button>
      </div>
      {g ? (
        <>
          <p>
            Choose Rowan’s build. The frog stays the same for this seed. Tap any Skill to inspect its
            Tags. ★ Lucky grants Advantage.
          </p>
          <div className="draft-picks">
            {options.map((o) => {
              const ids = Object.keys(o.allies) as CompanionId[]
              return (
                <button
                  key={o.choice}
                  aria-pressed={choice === o.choice}
                  onClick={() => select(o.choice)}
                >
                  <span>
                    <Pixel id="rowan" size={26} />
                    {ids.map((id) => (
                      <Pixel key={id} id={id} size={24} />
                    ))}
                  </span>
                  {o.rowan.theme}
                  <small>
                    {o.rowan.attacks.length} attacks ·{' '}
                    {ids.length ? ids.length + ' ' + (ids.length === 1 ? 'ally' : 'allies') : 'solo'}
                  </small>
                </button>
              )
            })}
          </div>
          <BuildSheet g={g} />
          <div className="confirm-draft">
            <small>Replaces this duel</small>
            <button className="gold" onClick={() => reset(start(Number(seed), choice))}>
              Use build <Glyph id="right" />
            </button>
          </div>
        </>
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
      <h3>
        Rowan · Health {a.health} · Stamina {a.stamina}
      </h3>
      {Object.values(skills).map((k) => (
        <div key={k.name}>
          <b>
            {k.name} {k.total}
          </b>{' '}
          · {k.bp} BP <div className="tagline">{k.list.map((t) => '[' + t + ']').join(' ')}</div>
        </div>
      ))}
      {s.flaw !== undefined && <p>{flawText(s, s.flaw)}</p>}
      <p>Marked for Improvement · {a.marks.join(', ') || 'None'}</p>
      {ids.map((id) => {
        const c = s.party[id]!,
          kit = companions[id]
        return (
          <section key={id}>
            <h3>
              {kit.name} · Health {kit.health} · {kit.bp} BP
            </h3>
            <div className="tagline">{kit.list.map((t) => '[' + t + ']').join(' ')}</div>
            {[kit.attack, kit.defend].map((k) => (
              <div key={k.name}>
                <b>
                  {k.name} {k.total}
                </b>{' '}
                · {k.bp} BP <div className="tagline">{k.list.map((t) => '[' + t + ']').join(' ')}</div>
              </div>
            ))}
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
        Defeat the Lantern Frog on the flooded bridge. Use the sandbox companions or roll a generated
        build. Deploy, then spend Action Points (AP) on your turn. Hold some back to Defend.
      </p>
      <details open>
        <summary>Combat Zones & turns</summary>
        <p>
          Each step costs 1 AP. Each Range Tag is an exact distance. Range 0 includes your own zone. A
          Skill with 0 and 2 cannot hit at 1. Target the frog by default, or change targets with the
          Target button. Initiative uses Stamina. Deployment and an empty Surprise Round precede Round 3.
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
          reversal. Disadvantage uses the higher. ★ Lucky grants Advantage. Advantage and Disadvantage
          cancel. Doubles, including 100, are Critical. Unless specified, Critical Failure costs 1 extra
          AP if available, otherwise Disadvantage on your next roll.
        </p>
        <p>
          Degrees = Skill Total minus roll. Defend costs 1 AP and subtracts successful opposition before
          an Attack resolves. You can pass. Late Defend spends AP and cannot change the result. No
          Reaction can be used twice on one event.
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
          In the fixed sandbox, tap a companion to add or remove it. Generated parties pay for their
          Independents from the same 600 Skill BP as Rowan. The sandbox allows 900 Skill BP for two
          companions and 1,200 for three. Select a portrait below the bridge to act on Rowan’s turn. End
          turn ends the shared turn. Only the target can use its Defend. Choose whose AP to spend before
          rolling when both pools are available. Companions cannot spend each other’s AP. If several are
          Defeated, choose the order of their Health rolls.
        </p>
        <p>
          Each companion has its own Combat Zone, Skills and Damage Value. Its Skill Total is its Health.
          It has no Stamina roll or AP threshold. Private AP expires when Rowan’s next turn starts.
        </p>
        <p>
          A Defeated companion loses its own AP. On Rowan’s next turn it rolls Health. A Critical Success
          reduces Damage by Final Degrees. In fixed builds, Cog and Glim have Health 10, so neither can
          roll a Critical Success at their current totals. A Critical Failure removes it for the duel.
          Withdrawing a Summon suspends its effects and cannot refresh AP within a turn.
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
        {Object.entries(tags).map(([t, r]) => (
          <p key={t}>
            <b>[{t}]</b> {r.text}
          </p>
        ))}
      </details>
      <details>
        <summary>Keyboard</summary>
        <p>
          Use 1–5 to select a zone and Enter to deploy. A and D move. For generated attacks, count from 1
          across each row, starting at the top left. In fixed duels S uses Strike or Bell Bash, F casts
          the selected fighter’s fire Skill. E ends the turn. R defends, P passes. Tab and Enter also
          work on every button. Escape closes dialogs.
        </p>
      </details>
      <p className="credit">
        MUTTS SRD 33 by Chad Bearsmith ·{' '}
        <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a> · Adapted for
        this duel.
      </p>
    </>
  )
}
function flawText(s: State, n: number) {
  const f = flawsFor(s)[n]
  return `${f.name} [Flaw] · [${f.bane}] · Static Magnitude ${f.magnitude} · ${f.points} Flaw Points. ${f.description} No bonus BP.`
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
  const [peek, show] = useState<Skill | null>(null)
  useEffect(() => show(null), [s])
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
  const kit = typeof source === 'string' ? companions[source] : null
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
    defend = command('defend')
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog') || cpu)
        return
      if (deploy && /^[1-5]$/.test(e.key) && +e.key !== b.zone) {
        select(+e.key)
        return
      }
      if (e.key === 'Enter' && (e.target as HTMLElement).closest('button,summary,a')) return
      if (generated && s.phase === 'turn' && /^[1-9]$/.test(e.key)) {
        const id = command(Number(e.key) - 1, selected)
        if (id) send(id)
        return
      }
      const cmd: Command | undefined = (
        {
          a: left,
          d: right,
          s: attack,
          f: fire,
          r: defend,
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
        {title('Lantern Frog', 'Enemy turn')}
        <div className="waiting">
          <Pixel id="frog" size={54} />
          {s.events.at(-1)?.text}
        </div>
      </>
    )
  if (deploy)
    return (
      <>
        {title('Choose your zone', 'Deployment')}
        <p>
          {b.zone ? 'Pick a starting zone.' : 'You deploy before the frog.'} Moving later costs 1 AP per
          zone.
        </p>
        <div className="deploy">
          <div className="stepper">
            <button
              aria-label="Previous zone"
              disabled={!zones.some((z) => z < zone && z !== b.zone)}
              onClick={() => select(zones.filter((z) => z < zone && z !== b.zone).at(-1)!)}
            >
              <Glyph id="left" />
            </button>
            Zone {romans[zone]}
            <button
              aria-label="Next zone"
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
        {title('Health rolls', 'Choose who rolls first')}
        <p>Each Defeated companion rolls its own Health. The last roll is automatic.</p>
        <div className="choices">
          {s.recovering!.map((id) => (
            <button key={id} onClick={() => send(`recover:${id}`)}>
              <Pixel id={id} />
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
    const r = s.pending!.defense ?? s.pending!.attack
    return (
      <>
        {title('Critical Success!', 'Choose one')}
        <p>
          {skillOf(s, r.side, r.skill).name} · {r.degrees} degrees · {unitName(s, r.payer)}{' '}
          {getActor(s, r.payer).ap} AP before cost
        </p>
        <div className="choices">
          {(
            [
              ['double', 'Double degrees'],
              ['free', 'Spend no AP'],
              ['flair', 'Next roll Advantage'],
              ['narrative', 'Ignore narrative harm'],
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
  if (s.phase === 'react' || s.phase === 'late') {
    const r = s.pending!.attack,
      late = s.phase === 'late'
    return (
      <>
        {title(
          late ? 'After resolution' : 'React to ' + skillOf(s, r.side, r.skill).name,
          unitName(s, source) +
            ' · ' +
            (source === payer ? '' : unitName(s, payer) + ' ') +
            points +
            ' AP'
        )}
        <p>
          {late
            ? 'The attack has resolved. A late Defend costs 1 AP and has no effect.'
            : `${r.degrees < 0 ? 'Miss' : 'Incoming'} · ${r.degrees} degrees${r.critical ? ' (Critical)' : ''}. ${r.degrees <= 0 ? 'No Damage expected. Pass to keep AP.' : 'Defend to oppose or pass to keep AP.'}`}
        </p>
        <div className="pair">
          <button className={late ? '' : 'gold'} onClick={() => send(defend!)}>
            <Pixel id="shield" />
            {late ? 'Late Defend' : 'Defend'}
            {generated ? ' ' + generated.defend.total + (generated.defend.lucky ? ' ★' : '') : ''} · 1 AP
          </button>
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
        <p>{flawText(s, s.offer!)}</p>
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
          s.phase === 'won' ? 'Victory!' : s.phase === 'dead' ? 'Run ended' : 'Rowan survived',
          'Duel complete'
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
          New duel
        </button>
      </>
    )
  function preview(skill: Skill): ButtonHTMLAttributes<HTMLButtonElement> {
    return {
      onPointerEnter: (e) => {
        if (e.pointerType === 'mouse') show(skill)
      },
      onPointerLeave: () => show(null),
      onFocus: (e) => {
        if (e.currentTarget.matches(':focus-visible')) show(skill)
      },
      onBlur: () => show(null),
    }
  }
  function card(cmd: Command | undefined, icon: Icon, label: string, meta: string, skill?: Skill) {
    return (
      <button
        className="action"
        {...(skill && preview(skill))}
        disabled={!allowed(cmd)}
        onClick={() => send(cmd!)}
      >
        <Pixel id={icon} size={32} />
        {label}
        <small>{meta}</small>
      </button>
    )
  }
  return (
    <>
      {peek && (
        <aside className="skill-preview" aria-live="off">
          <strong>
            <Sigil skill={peek} />
            {peek.name}
          </strong>
          <div>1 AP · Total {peek.total}</div>
          <div>Range {peek.range.join(', ')}</div>
          <p>
            {peek.damage} · Distance {distanceTo(selected)}
          </p>
        </aside>
      )}
      <div className="title command-title">
        <div className="portrait">
          <Pixel id={typeof source === 'string' ? source : 'portrait'} size={170} />
        </div>
        {unitName(s, source)}
        {generated && (
          <div className="range-caption">
            Distance {distanceTo(selected)} · 1 AP each
            {generated.attacks.some((k) => k.lucky) && <span>★ Lucky</span>}
          </div>
        )}
        <button
          ref={targetButton}
          className={'target' + (selected === 1 ? '' : ' friendly')}
          aria-haspopup="dialog"
          onClick={() => pick(true)}
        >
          <Pixel id={selected === 1 ? 'frog' : selected === 0 ? 'rowan' : selected} size={24} />
          Target · {selected === source ? 'Self' : unitName(s, selected)} <Glyph id="down" />
        </button>
      </div>
      {picking && (
        <Modal title="Choose target" close={closePicker}>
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
                  <Pixel id={id === 1 ? 'frog' : id === 0 ? 'rowan' : id} size={38} />
                  <span>
                    {unitName(s, id)}
                    <small>
                      {id === source ? 'Self' : id === 1 ? 'Enemy' : 'Ally'} · Zone {romans[u.zone]}
                      {u.damage >= threshold(u) ? ' · Defeated' : ''}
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
      {generated && (
        <>
          <div className="rolled-actions">
            {generated.attacks.map((k, i) => {
              const cmd = command(i, selected)
              return (
                <button
                  className="cast"
                  {...preview(k)}
                  key={k.name}
                  aria-keyshortcuts={String(i + 1)}
                  title={k.list.map((t) => '[' + t + ']').join(' ')}
                  disabled={!cmd}
                  onClick={() => send(cmd!)}
                >
                  <Sigil skill={k} />
                  <span>
                    {k.name}
                    {k.lucky ? ' ★' : ''}
                    <small>{!points ? 'No AP' : k.damage + ' · ' + k.range.join(', ')}</small>
                  </span>
                  <b>{k.total}</b>
                </button>
              )
            })}
          </div>
        </>
      )}
      <div
        className={generated ? 'actions quick' : kit ? 'actions companion-actions' : 'actions classic'}
      >
        {!generated &&
          (!kit || kit.attackId === 'strike') &&
          card(
            attack,
            'sword',
            kit?.attack.name ?? 'Strike',
            !points
              ? 'No AP'
              : !allowed(attack)
                ? 'Same zone'
                : `${skillOf(s, source, 'strike').total} · 1 AP`,
            skillOf(s, source, 'strike')
          )}
        {!generated &&
          (!kit || kit.attackId === 'fire') &&
          card(
            fire,
            'fire',
            kit?.attack.name ?? 'Fire Bolt',
            !points
              ? 'No AP'
              : !allowed(fire)
                ? 'Too far'
                : `${skillOf(s, source, 'fire').total} · 1 AP`,
            skillOf(s, source, 'fire')
          )}
        {kit && body && (body.anchored || body.stationary) ? (
          <div className="move fixed">
            <Pixel id={kit.art} size={36} />
            {body.anchored ? 'Anchored' : 'Stationary'}
            <small>{body.anchored ? 'With Rowan' : 'Cannot move'}</small>
          </div>
        ) : (
          <div className="move">
            <div>
              <button aria-label="Move left" disabled={!left} onClick={() => send(left!)}>
                <Glyph id="left" />
              </button>
              <Pixel id="boot" size={28} />
              <button aria-label="Move right" disabled={!right} onClick={() => send(right!)}>
                <Glyph id="right" />
              </button>
            </div>
            <span>
              Move<small>1 AP</small>
            </span>
          </div>
        )}
        {card('end', 'flag', 'End turn', 'Keep ' + Math.min(retention(a), a.ap) + ' AP')}
      </div>
    </>
  )
}
function App({ initial, blocked }: { initial: State; blocked: boolean }) {
  const [s, set] = useState(initial),
    [zone, select] = useState(2),
    [modal, open] = useState<DialogName | null>(null)
  const [seed, input] = useState(String(initial.seed)),
    [audio, toggle] = useState(true)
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
    getActor(s, focus).damage < threshold(getActor(s, focus))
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
            : cmd === 'toggle:pip'
              ? [659, 988, 784]
              : cmd === 'toggle:cog'
                ? [392, 523]
                : cmd === 'toggle:glim'
                  ? [784, 1046]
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
    if (!blocked)
      saveRun(s).catch(() => warn('Autosave unavailable. Export your duel from the restart menu.'))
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
  const locked = s.phase === 'defeat'
  const valid = /^\d+$/.test(seed) && Number(seed) <= 4294967295
  return (
    <main
      onPointerDown={() => {
        if (audio) unlock()
      }}
      onKeyDown={() => {
        if (audio) unlock()
      }}
    >
      <nav>
        <div className="brand">
          <Pixel id="mark" size={40} />
          <h1>
            MUTTS <em>CRAWL</em>
          </h1>
        </div>
        <div className="location">
          <Pixel id="pin" size={21} />
          Bellwater Causeway
        </div>
        <div className="tools">
          <button
            title={audio ? 'Mute sound' : 'Enable sound'}
            aria-label={audio ? 'Mute sound' : 'Enable sound'}
            onClick={() => {
              if (!audio) {
                unlock()
                chime([440, 660])
              }
              toggle(!audio)
            }}
          >
            <Glyph id={audio ? 'sound' : 'mute'} />
          </button>
          <button title="Field guide" aria-label="Field guide" onClick={() => open('book')}>
            <Glyph id="book" />
          </button>
          <button
            title="Restart and saves"
            aria-label="Restart and saves"
            onClick={() => open('restart')}
          >
            <Glyph id="restart" />
          </button>
        </div>
      </nav>
      <Stage s={s} inspect={open} source={source} zone={zone} select={select} />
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
          <i className="diamond" />{' '}
          {s.builds ? (
            <button onClick={() => open('sheet')}>{s.builds.rowan.theme} · Skills</button>
          ) : (
            'Combat sandbox'
          )}
        </span>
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
          Save & update
        </button>
      )}
      {modal && (
        <Modal
          key={modal}
          title={
            typeof modal === 'number'
              ? 'Combat Zone ' + romans[modal]
              : {
                  draft: 'Roll builds',
                  sheet: 'Duel builds',
                  book: 'Field guide',
                  log: 'Battle log',
                  restart: 'Duel setup',
                  death: 'End this run?',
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
                <button onClick={() => open(null)}>Go back</button>
                <button
                  className="gold"
                  onClick={() => {
                    send('death')
                    open(null)
                  }}
                >
                  Confirm death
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
                    Start duel opens the fixed sandbox. For generated Skills, choose Roll builds and pick
                    a build. Either choice replaces your save once you start.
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
                    <button onClick={() => input(String(crypto.getRandomValues(new Uint32Array(1))[0]))}>
                      Random seed
                    </button>
                    <button
                      className="gold"
                      disabled={!valid}
                      onClick={() => reset(start(Number(seed)))}
                    >
                      Start duel
                    </button>
                  </div>
                  <button className="new-build" onClick={() => open('draft')}>
                    <Pixel id="dice" />
                    Roll builds
                  </button>
                  {!valid && <p>Use a whole number from 0 to 4294967295.</p>}
                </>
              )}
              <h3>Local save</h3>
              <p>Progress saves on this device. Importing a duel replaces the current one.</p>
              <div className="pair">
                <button
                  onClick={() => {
                    const a = document.createElement('a')
                    a.href = URL.createObjectURL(new Blob([serialize(s)], { type: 'application/json' }))
                    a.download = 'bellwater-' + s.seed + '.json'
                    a.click()
                    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
                  }}
                >
                  Export duel
                </button>
                {!locked && (
                  <label className="file">
                    Import duel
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
