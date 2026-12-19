import { modelOf } from '../encounters/cast.ts'
import { createPortal } from 'react-dom'
import { createContext, useContext, type ReactNode, useState } from 'react'
import { Skill } from '../encounters/Info.tsx'
import { Figure } from '../encounters/Field.tsx'
import { labelOf } from '../rules/bindings.ts'
import { fusionQuote, rewardTagged, type Pair, type Reference } from '../rules/progression.ts'
import { relieve, stepParty, trainingFee, type Party } from '../rules/party.ts'
import { townSeed } from '../world/region.ts'
import { inventory, item, resale, same, stock } from './goods.ts'
import { removal, type Journey, type Act } from './journey.ts'
export const CommandSlot = createContext<HTMLDivElement | null>(null)
export function Controls({ children }: { children: ReactNode }) {
  const slot = useContext(CommandSlot)
  return slot ? createPortal(children, slot) : null
}
export type Screen = { j: Journey; send: (a: Act) => void }
function attempt<T>(fn: () => T) {
  try {
    return { value: fn() }
  } catch (e) {
    return { error: (e as Error).message }
  }
}
function owner(ref: Reference) {
  return ref.independent ? ref.independent + ' · ' : ''
}
export function Sheet({
  s,
  name = 'Character',
  view = 'all',
}: {
  s: Party
  name?: string
  view?: 'all' | 'Skills' | 'Equipment'
}) {
  return (
    <>
      {s.field.map((u) => (
        <section key={u.id}>
          <h3>
            {u.body?.displayName ?? u.body?.name ?? name}
            <small>
              Damage {u.damage} / {u.threshold}
            </small>
          </h3>
          {inventory(s)
            .filter(
              (i) =>
                i.ref.independent === u.body?.name &&
                (view === 'all' || i.p.labels.includes('Transferable') === (view === 'Equipment'))
            )
            .map(({ p, ref }) => (
              <div key={p.name}>
                <Skill p={p} />
                {p.displayName && <p>Original name · {p.name}</p>}
                {s.marks.some((m) => same(m, ref)) && <b>Marked for Improvement</b>}
                {p.labels.includes('Transferable') && resale(s, ref).remaining !== undefined && (
                  <b>{resale(s, ref).remaining} Uses Remaining</b>
                )}
              </div>
            ))}
          {view === 'all' &&
            s.build.independent
              .find((i) => i.ownerSkill === u.body?.name)
              ?.flaws.map((p) => <Skill key={p.name} p={p} />)}
        </section>
      ))}
    </>
  )
}
export function Rest({ j, send }: Screen) {
  return (
    <>
      <p>
        Restore the whole party and clear Fatigue. Improvement marks carry over until you complete a
        dungeon and return safely.
      </p>
      <Controls>
        <button className="gold" onClick={() => send({ type: 'townRest' })}>
          Full Rest · Free
        </button>
      </Controls>
    </>
  )
}
export function Training({ j: { party: s }, send }: Screen) {
  const [train, set] = useState<Reference[]>([])
  const cost = train.reduce((n, r) => n + trainingFee(s, r), 0)
  return (
    <>
      <h3>
        Dungeon Cleared <small>{s.wealth}¤ Available</small>
      </h3>
      <p>
        Choose any unmarked Skills to Train before rolling Improvement. Health and Stamina share one fee
        and one roll. This opportunity ends when you continue.
      </p>
      <Controls>
        <button className="gold" onClick={() => send({ type: 'training', train })}>
          {cost ? 'Train · ' + cost + '¤' : 'Skip Training'}
        </button>
      </Controls>
      <h3>Training</h3>
      {inventory(s)
        .filter(
          ({ p }) =>
            p.fn !== 'Flaw' &&
            !p.labels.includes('No Improvement') &&
            !(p.fn === 'Universal' && p.name === 'Stamina')
        )
        .map(({ p, ref }, i) => {
          const marked = s.marks.some((r) => same(r, ref)),
            chosen = train.some((r) => same(r, ref))
          const fee = trainingFee(s, ref)
          return (
            <div className="service" key={i}>
              <button
                aria-pressed={chosen || marked}
                disabled={marked || (!chosen && cost + fee > s.wealth)}
                onClick={() => set(chosen ? train.filter((r) => !same(r, ref)) : [...train, ref])}
              >
                {owner(ref)}
                {p.fn === 'Universal' ? 'Health & Stamina' : (p.displayName ?? p.name)} ·{' '}
                {marked ? 'Marked' : (chosen ? '✓ ' : '') + fee + '¤'}
              </button>
              <details>
                <summary>
                  {p.fn === 'Universal' ? s.build.universal.reduce((n, u) => n + u.points, 0) : p.points}{' '}
                  BP · Inspect
                </summary>
                {p.fn === 'Universal' ? (
                  s.build.universal.map((u) => <Skill key={u.name} p={u} />)
                ) : (
                  <Skill p={p} />
                )}
              </details>
            </div>
          )
        })}
    </>
  )
}
export function Improve({ j: { party: s }, send }: Screen) {
  const pending = s.pending
  const [add, choose] = useState<number>()
  const [remove, omit] = useState<number>()
  if (!pending)
    return (
      <>
        <p>
          Choose a marked Skill to roll its Improvement. Health and Stamina share a mark. Choose one
          before rolling.
        </p>
        {s.marks.map((skill, i) => (
          <button key={i} onClick={() => send({ type: 'improve', skill })}>
            {owner(skill)}
            {item(s, skill).displayName ?? skill.name} · Roll
          </button>
        ))}
      </>
    )
  const { skill, gain, choices, die } = pending
  const p = item(s, skill)
  const action = { type: 'upgrade', add, remove } as const
  const preview = attempt(() => item(stepParty(s, action), skill))
  return (
    <>
      <h3>
        {owner(skill)}
        {die ? 'Improvement Roll ' + die : 'Fusion'} · +{gain} BP
      </h3>
      <Skill p={p} />
      {p.fn !== 'Universal' && (
        <>
          <h3>Optional Upgrade</h3>
          <div className="picks">
            {choices.map((b, i) => (
              <button key={i} aria-pressed={i === add} onClick={() => choose(i === add ? undefined : i)}>
                [{labelOf(b)}]
              </button>
            ))}
            <button aria-pressed={add === undefined} onClick={() => choose(undefined)}>
              No Addition
            </button>
          </div>
          <label>
            Remove{' '}
            <select
              value={remove ?? ''}
              onChange={(e) => omit(e.target.value === '' ? undefined : +e.target.value)}
            >
              <option value="">None</option>
              {p.labels.map(
                (l, i) =>
                  i > 0 && (
                    <option value={i} key={i}>
                      [{l}]
                    </option>
                  )
              )}
            </select>
          </label>
        </>
      )}
      <h3>Result</h3>
      {preview.value ? (
        <>
          <Skill p={preview.value} />
          {p.fn === 'Independent' && (
            <p>
              Base Defeat Threshold · {3 * p.total!} → {3 * preview.value.total!}
            </p>
          )}
        </>
      ) : (
        <p role="alert">{preview.error}</p>
      )}
      <Controls>
        <button className="gold" disabled={!preview.value} onClick={() => send(action)}>
          Confirm +{gain} BP
        </button>
      </Controls>
    </>
  )
}
export function Market({ j, send }: Screen) {
  const s = j.party
  return (
    <>
      <h3>
        New Stock After Victory<small>{s.wealth}¤</small>
      </h3>
      {stock(townSeed(j.seed, j.world.town), j.wins, !!j.world.town).map(({ skill, price }, index) => {
        const sold = j.sold.includes(index + 3 * j.world.town)
        const owned = s.build.skills.some((p) => p.name === skill.name)
        return (
          <div key={index} className="service">
            <Skill p={skill} />
            <button
              disabled={sold || owned || s.wealth < price}
              onClick={() => send({ type: 'buy', index })}
            >
              {sold ? 'Sold' : owned ? 'Owned' : 'Buy ' + skill.name + ' · ' + price + '¤'}
            </button>
          </div>
        )
      })}
      <h3>Owned Equipment</h3>

      {inventory(s)
        .filter(({ p }) => p.labels.includes('Transferable'))
        .map(({ p, ref }, i) => {
          const { remaining, price, from } = resale(s, ref)
          return (
            <div key={i} className="service">
              <b>
                {ref.independent ?? j.identity.name}
                {remaining !== undefined ? ' · ' + remaining + ' Uses Remaining' : ''}
              </b>
              <Skill p={p} />
              <div className="picks">
                <button
                  onClick={() => {
                    if (confirm('Sell ' + p.name + ' for ' + price + '¤?'))
                      send({ type: 'resell', skill: ref })
                  }}
                >
                  Sell · {price}¤
                </button>
                {s.field
                  .filter((u) => u.id !== from)
                  .map((u) => (
                    <button
                      key={u.id}
                      onClick={() => send({ type: 'transfer', from, to: u.id, name: p.name })}
                    >
                      Give to {u.body?.name ?? j.identity.name}
                    </button>
                  ))}
              </div>
            </div>
          )
        })}
    </>
  )
}
export function Fusion({ j: { party: s }, send }: Screen) {
  const [a, first] = useState(0),
    [b, second] = useState(0),
    [pairs, pair] = useState<Pair[]>([])

  const pool = inventory(s).filter(({ p }) => !rewardTagged(p) && !['Universal', 'Flaw'].includes(p.fn))
  const primary = pool[a]
  const independent = primary.p.fn === 'Independent'
  const others = pool.filter(
    (i) =>
      i.ref.independent === primary.ref.independent &&
      i.p !== primary.p &&
      (i.p.fn === 'Independent') === independent
  )
  const secondary = others[b]
  const options = (list: typeof pool) =>
    list.map(({ p, ref }, i) => (
      <option key={i} value={i}>
        {owner(ref)}
        {p.displayName ?? p.name} · {p.points} BP
      </option>
    ))
  const inner = (name: string) => pool.filter((i) => i.ref.independent === name)
  const action =
    secondary &&
    ({
      type: 'fuse',
      primary: primary.ref,
      secondary: secondary.ref,
      pairs: independent ? pairs : undefined,
    } as const)
  const { value: q, error } = attempt(() => {
    if (!action) throw Error('No eligible secondary Skill for this owner.')
    const quote = fusionQuote(s.build, action.primary, action.secondary, action.pairs)
    stepParty(s, action)
    return quote
  })
  return (
    <>
      <p>
        Keep the primary. Sacrifice the secondary. Round the average BP up, then add 25. Each pair costs
        five times its primary’s Training fee and receives an Upgrade. Sacrificed Skills lose their
        marks.
      </p>
      <label>
        Primary{' '}
        <select
          value={a}
          onChange={(e) => {
            first(+e.target.value)
            second(0)
            pair([])
          }}
        >
          {options(pool)}
        </select>
      </label>
      <Skill p={primary.p} />
      {secondary && (
        <>
          <label>
            Secondary{' '}
            <select
              value={b}
              onChange={(e) => {
                second(+e.target.value)
                pair([])
              }}
            >
              {options(others)}
            </select>
          </label>
          <Skill p={secondary.p} />
          {independent && (
            <>
              <h3>Pair Their Skills</h3>
              {inner(primary.p.name).map(({ p }) => (
                <label key={p.name}>
                  {p.name}{' '}
                  <select
                    value={pairs.find((t) => t.primary === p.name)?.secondary ?? ''}
                    onChange={(e) => {
                      const next = pairs.filter((t) => t.primary !== p.name)
                      if (e.target.value) next.push({ primary: p.name, secondary: e.target.value })
                      pair(next)
                    }}
                  >
                    <option value="">Unpaired</option>
                    {inner(secondary.p.name).map((i) => (
                      <option
                        key={i.p.name}
                        disabled={pairs.some((x) => x.secondary === i.p.name && x.primary !== p.name)}
                      >
                        {i.p.name}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </>
          )}
        </>
      )}
      {q ? (
        <>
          <h3>
            {primary.p.name} → {q.main.points} BP · {q.main.cost}¤
          </h3>
          {q.inner.map((t) => (
            <p key={t.skill.name}>
              {t.skill.name} → {t.points} BP · {t.cost}¤ · Sacrifice {t.secondary}
            </p>
          ))}
          <p>Lost permanently · {[secondary.p.name, ...q.lost, ...q.flaws].join(', ')}</p>
          {q.equipment.length > 0 && <p>Retained · {[...q.equipment, ...q.attached].join(', ')}</p>}
          <Controls>
            <button
              className="gold"
              onClick={() => {
                if (
                  confirm(
                    'Permanently sacrifice ' +
                      secondary.p.name +
                      ' and the listed losses for ' +
                      q.cost +
                      '¤?'
                  )
                )
                  send(action)
              }}
            >
              Fuse · {q.cost}¤
            </button>
          </Controls>
        </>
      ) : (
        <p>{error}</p>
      )}
    </>
  )
}
export function Flaws({ j, send }: Screen) {
  const s = j.party
  const flaws = s.build.skills.filter((p) => p.fn === 'Flaw')
  return (
    <>
      <p>
        Personal Flaws persist through Rest. Each 5 FP reduction costs {removal(5)}¤. You can also use
        rare relief Rewards. Independent Skills keep their own Flaws.
      </p>
      <h3>Wealth · {s.wealth}¤</h3>
      {!flaws.length && <h3>No Personal Flaws</h3>}
      {flaws.map((p) => {
        const weakened = attempt(() => item(relieve(s, p.name, true), { name: p.name })).value
        const cost = removal(p.points)
        function spend(method: 'reduce' | 'remove' | 'reward') {
          if (
            confirm(
              (method === 'reduce'
                ? 'Spend ' + removal(5) + '¤ to weaken '
                : method === 'remove'
                  ? 'Spend ' + cost + '¤ to remove '
                  : 'Spend a relief Reward on ') +
                p.name +
                '?'
            )
          )
            send({ type: 'flaw', name: p.name, method })
        }
        return (
          <div className="service" key={p.name}>
            <Skill p={p} />
            {weakened && (
              <button disabled={s.wealth < removal(5)} onClick={() => spend('reduce')}>
                Reduce to Magnitude {weakened.magnitude} · {removal(5)}¤
              </button>
            )}
            <button disabled={s.wealth < cost} onClick={() => spend('remove')}>
              Remove · {cost}¤
            </button>
            {j.relief > 0 && (
              <button onClick={() => spend('reward')}>Use Relief Reward · {j.relief} Left</button>
            )}
          </div>
        )
      })}
    </>
  )
}
export function Prize({ j, send }: Screen) {
  const a = j.offer!
  const s = j.party
  return (
    <>
      <h3>{j.message.replaceAll('¤', ' Wealth')}</h3>
      {a.type === 'awardSkill' ? (
        <>
          <Skill p={a.skill} />
          {a.independent &&
            [...a.independent.skills, ...a.independent.flaws].map((p) => <Skill key={p.name} p={p} />)}
        </>
      ) : (
        <>
          <h3>
            {owner(a.skill)}Tag Reward · [{labelOf(a.tag)}]
          </h3>
          <Skill p={item(s, a.skill)} />
          <h3>After Reward</h3>
          <Skill p={item(stepParty(s, a), a.skill)} />
        </>
      )}
      <Controls>
        <button onClick={() => send({ type: 'reward', accept: false })}>Decline Bonus</button>
        <button className="gold" onClick={() => send({ type: 'reward', accept: true })}>
          Accept Reward
        </button>
      </Controls>
    </>
  )
}
export function Evolve({ j, send }: Screen) {
  const { ref, tag, title, appearance } = j.evolution!
  const p = item(j.party, ref)
  const before = j.looks['player/' + ref.name]
  return (
    <>
      <h3>Gained [{tag}]</h3>
      <Skill p={p} />
      <p>
        {appearance && modelOf(before) !== modelOf(appearance)
          ? 'Choose a name and form.'
          : 'Choose a name.'}{' '}
        Either way, the Skill keeps its new Tag and BP.
      </p>
      {appearance && modelOf(before) !== modelOf(appearance) && (
        <div className="forms">
          <Figure look={before} face={false} /> → <Figure look={appearance} face={false} />
        </div>
      )}
      <Controls>
        <button onClick={() => send({ type: 'evolve', accept: false })}>
          Keep {p.displayName ?? p.name}
        </button>
        <button className="gold" onClick={() => send({ type: 'evolve', accept: true })}>
          Adopt {title}
        </button>
      </Controls>
    </>
  )
}
