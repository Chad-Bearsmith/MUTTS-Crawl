import { defeatThreshold } from '../dice.ts'
import { attachments, equipment, independentGear } from '../rules/equipment.ts'
import { modelOf } from '../encounters/cast.ts'
import { createPortal } from 'react-dom'
import { createContext, useContext, type ReactNode, useState } from 'react'
import { Skill } from '../encounters/Info.tsx'
import { Figure } from '../encounters/Field.tsx'
import { training } from '../rules/advancement.ts'
import type { Purchase } from '../rules/construction.ts'
import { tagText } from '../tagText.ts'
import { labelOf } from '../rules/bindings.ts'
import { fusionQuote, fusionKind, ownedSkills, type Pair, type Reference } from '../rules/progression.ts'
import { reductionPreview, stepParty, trainingFee, upgradeRepairs, type Party } from '../rules/party.ts'
import { inventory, item, resale, same } from './goods.ts'
import { removal, otherOffer, townStock, type Journey, type Act } from './journey.ts'
export const CommandSlot = createContext<HTMLDivElement | null>(null)
export function Controls({ children }: { children: ReactNode }) {
  const slot = useContext(CommandSlot)
  return slot ? createPortal(children, slot) : null
}
export type Screen = { j: Journey; send: (a: Act) => void }
function readableError(e: unknown) {
  const message = (e as Error).message
  if (message.startsWith('Missing dependency ')) {
    const [, skill, kind, name] = JSON.parse(message.slice('Missing dependency '.length))
    if (kind === 'Shared') return skill + ' requires an Independent.'
    if (kind === 'Inherited') return skill + ' requires two Independents.'
    return skill + ' requires ' + (kind === 'Skill' ? '' : kind + ' ') + name + '.'
  }
  return message
}
function attempt<T>(fn: () => T) {
  try {
    return { value: fn() }
  } catch (e) {
    return { error: readableError(e) }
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
                (view === 'all' || equipment(i.p) === (view === 'Equipment'))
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
        Fully restore the party. Improvement marks carry over until you complete a dungeon and return
        safely.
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
function strength(p: Purchase) {
  if (p.fn === 'Independent') return 'Threshold ' + defeatThreshold(p.total!)
  if (p.fn === 'Passive') return 'Magnitude ' + p.magnitude + ' · ' + p.remainder + '/5 BP saved'
  return 'Total ' + p.total
}
function changeText(tag: string, companion?: string) {
  return '[' + tagText(tag) + ']' + (companion ? ' + [' + tagText(companion) + ']' : '')
}

// Do not silently drop a dependent Tag. Each menu entry describes the
// entire edit, and is checked by the same command as confirmation.
function removalChoices(s: Party, p: Purchase, add?: number) {
  const options: {
    value: string
    label: string
    remove: number
    repair?: number
    lost: string
    gained?: string
  }[] = []
  const pairs = new Set<string>()
  for (let remove = 1; remove < p.labels.length; remove++) {
    const repairs = upgradeRepairs(s, add, remove)
    const lost = changeText(p.labels[remove])
    if (!repairs.length) {
      if (
        (!s.mandatoryTags && !equipment(p)) ||
        attempt(() => stepParty(s, { type: 'upgrade', add, remove })).value
      )
        options.push({ value: String(remove), label: lost, remove, lost })
      continue
    }
    for (const [repair, edit] of repairs.entries()) {
      if (!attempt(() => stepParty(s, { type: 'upgrade', add, remove, repair })).value) continue
      if (edit.remove !== undefined) {
        const key = [remove, edit.remove].sort().join('-')
        if (pairs.has(key)) continue
        pairs.add(key)
      }
      const pair = edit.remove === undefined ? lost : changeText(p.labels[remove], p.labels[edit.remove])
      const gained = edit.tag && tagText(labelOf(edit.tag))
      options.push({
        value: remove + '-' + repair,
        label: gained ? pair + ' → [' + gained + ']' : pair,
        remove,
        repair,
        lost: pair,
        gained,
      })
      // One seeded replacement per removal, in addition to a paired removal.
      if (gained) break
    }
  }
  return options
}

export function Improve({ j: { party: s }, send }: Screen) {
  const pending = s.pending
  const [add, choose] = useState<number>()
  const [selection, omit] = useState('')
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
  const exchange = add === undefined ? undefined : pending.exchanges?.[add]
  const removals = exchange == null ? removalChoices(s, p, add) : []
  const picked = removals.find((v) => v.value === selection)
  const remove = exchange ?? picked?.remove
  const action = {
    type: 'upgrade',
    add,
    remove,
    ...(picked?.repair !== undefined ? { repair: picked.repair } : {}),
  } as const
  function addition(i: number, extra?: string) {
    const companion = pending!.companions?.[i]
    return changeText(labelOf(choices[i]), companion ? labelOf(companion) : extra)
  }
  const preview = attempt(() => {
    const next = stepParty(s, action)
    const defeated = next.field.filter(
      (u) => u.defeated && s.field.some((old) => old.id === u.id && !old.defeated)
    )
    return { skill: item(next, skill), defeated }
  })
  function select(i?: number) {
    choose(i)
    omit('')
  }
  const base = item(stepParty(s, { type: 'upgrade' }), skill)
  const gear = equipment(p)
  const fee = gear ? 0 : trainingFee(s, skill),
    nextFee = training(
      (p.fn === 'Universal' ? s.build.universal.reduce((v, q) => v + q.points, 0) : p.points) + gain
    )
  return (
    <>
      <h3>
        {owner(skill)}
        {die ? 'Improvement Roll ' + die : gear ? 'Equipment Fusion' : 'Fusion'} · +{gain} BP
      </h3>
      <Skill p={p} />
      {p.fn !== 'Universal' && (
        <>
          {!choices.length && <p>No new Tag offered. Keep the BP or remove a Tag.</p>}
          {choices.length > 0 && (
            <>
              <h3>Optional Upgrade</h3>
              <div className="growth-list">
                <button aria-pressed={add === undefined} onClick={() => select()}>
                  No Addition <span>{strength(base)}</span>
                </button>
                {choices.map((_, i) => {
                  const removed = pending.exchanges?.[i] ?? undefined
                  const next = item(stepParty(s, { type: 'upgrade', add: i, remove: removed }), skill)
                  return (
                    <button
                      key={i}
                      aria-pressed={i === add}
                      onClick={() => select(i === add ? undefined : i)}
                    >
                      <span>
                        {removed !== undefined && <>{changeText(p.labels[removed])} → </>}
                        {addition(i)}
                      </span>
                      <span>{strength(next)}</span>
                    </button>
                  )
                })}
              </div>
            </>
          )}
          {removals.length > 0 && (
            <label>
              Remove a Tag (optional){' '}
              <select value={selection} onChange={(e) => omit(e.target.value)}>
                <option value="">None</option>
                {removals.map((v) => (
                  <option key={v.value} value={v.value}>
                    {v.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </>
      )}
      <h3>
        Result{' '}
        <small>
          {gear
            ? 'Equipment · ' + base.points + ' BP'
            : 'Training · ' + (fee === nextFee ? fee : fee + ' → ' + nextFee) + ' Wealth'}
        </small>
      </h3>
      {preview.value ? (
        <>
          {preview.value.defeated.map((u) => (
            <p role="alert" key={u.id}>
              {u.body?.displayName ?? u.body?.name ?? 'Your character'} will be Defeated at the new
              Threshold of {u.threshold}.
            </p>
          ))}
          <Skill p={preview.value.skill} />
          {remove !== undefined && (
            <p>
              Lose {picked?.lost ?? changeText(p.labels[remove])}
              {add !== undefined ? ' · Gain ' + addition(add, picked?.gained) : ''}
            </p>
          )}
          {add !== undefined &&
            choices[add].id === 'unique.innate' &&
            preview.value.skill.labels.some((l) => l.startsWith('Cooldown ')) && (
              <p>Innate removes the AP cost. Cooldown still applies.</p>
            )}
          {p.fn === 'Passive' && <p>{strength(preview.value.skill)} across all Boons.</p>}
          {p.fn === 'Independent' && (
            <p>
              Base Defeat Threshold · {defeatThreshold(p.total!)} →{' '}
              {defeatThreshold(preview.value.skill.total!)}
            </p>
          )}
        </>
      ) : (
        <p role="alert">{preview.error}</p>
      )}
      <Controls>
        <button className="gold" disabled={!preview.value} onClick={() => send(action)}>
          {exchange != null || picked?.repair !== undefined
            ? 'Confirm Exchange'
            : 'Confirm +' + gain + ' BP'}
        </button>
      </Controls>
    </>
  )
}
function FixedDetails({ kit }: { kit: { skills: Purchase[]; flaws: Purchase[] } }) {
  return (
    <details>
      <summary>Fixed Skills &amp; Flaws</summary>
      {[...kit.skills, ...kit.flaws].map((p) => (
        <Skill key={p.name} p={p} />
      ))}
    </details>
  )
}
export function Market({ j, send }: Screen) {
  const s = j.party
  return (
    <>
      <h3>
        Restock on Dungeon Clear<small>{s.wealth}¤</small>
      </h3>
      {townStock(j).map(({ skill, price, independent, attachments }, index) => {
        const sold = j.sold.includes(index + 3 * j.world.town)
        const owned = s.build.skills.some(
          (p) => p.name === skill.name || attachments?.some((a) => a.name === p.name)
        )
        const blocked =
          !sold &&
          !owned &&
          s.wealth >= price &&
          attempt(() => stepParty(s, { type: 'buyEquipment', skill, price, independent, attachments }))
            .error
        return (
          <div key={index} className="service">
            <Skill p={skill} />
            {independent && <FixedDetails kit={independent} />}
            {attachments?.map((p) => (
              <Skill key={p.name} p={p} />
            ))}
            {blocked && <p>{blocked}</p>}
            <button
              disabled={sold || owned || !!blocked || s.wealth < price}
              onClick={() => send({ type: 'buy', index })}
            >
              {sold ? 'Sold' : owned ? 'Owned' : 'Buy ' + skill.name + ' · ' + price + '¤'}
            </button>
            {!sold && !owned && !blocked && s.wealth >= price && (
              <small>{s.wealth - price} Wealth after purchase</small>
            )}
          </div>
        )
      })}
      <h3>Owned Equipment</h3>

      {inventory(s)
        .filter(({ p }) => p.labels.includes('Transferable') || independentGear(p))
        .map(({ p, ref }, i) => {
          const { remaining, price, from } = resale(s, ref)
          const blocked = attempt(() => stepParty(s, { type: 'sell', skill: ref, price })).error
          return (
            <div key={i} className="service">
              <b>
                {ref.independent ?? j.identity.name}
                {remaining !== undefined ? ' · ' + remaining + ' Uses Remaining' : ''}
              </b>
              <Skill p={p} />
              {inventory(s)
                .filter(
                  (t) =>
                    t.ref.independent === ref.independent &&
                    t.p.bindings.some((b) => b.id === 'reward-unique.attached-to-x' && b.x === p.name)
                )
                .map((t) => (
                  <Skill key={t.p.name} p={t.p} />
                ))}
              {independentGear(p) && (
                <FixedDetails kit={s.build.independent.find((i) => i.ownerSkill === p.name)!} />
              )}
              {blocked && <p>{blocked}</p>}
              <div className="picks">
                <button
                  disabled={!!blocked}
                  onClick={() => {
                    if (confirm('Sell ' + p.name + ' for ' + price + '¤?'))
                      send({ type: 'resell', skill: ref })
                  }}
                >
                  Sell · {price}¤
                </button>
                {!independentGear(p) &&
                  s.field
                    .filter((u) => u.id !== from && !(u.body && independentGear(u.body)))
                    .map((u) => {
                      const transfer = { type: 'transfer' as const, from, to: u.id, name: p.name }
                      const reason = attempt(() => stepParty(s, transfer)).error
                      return (
                        <div key={u.id}>
                          <button disabled={!!reason} onClick={() => send(transfer)}>
                            Give to {u.body?.name ?? j.identity.name}
                          </button>
                          {reason && reason !== blocked && <small>{reason}</small>}
                        </div>
                      )
                    })}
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

  const [gear, setGear] = useState(false)
  const kit = inventory(s).map((i) => ({ ...i, kind: fusionKind(s.build, i.ref, i.p) }))
  const items = kit.filter((i) => i.kind === 'Equipment').sort((x, y) => x.p.points - y.p.points)
  const canCombine = (x: (typeof items)[number], y: (typeof items)[number]) =>
    x.ref.independent === y.ref.independent && x.p !== y.p && y.p.points > x.p.points - 50
  const eligible = items.filter((i) => items.some((t) => canCombine(i, t)))
  const pool = gear ? eligible : kit.filter((i) => i.kind === 'Skill' || i.kind === 'Independent')
  const primary = pool[a]
  const tabs = eligible.length > 0 && (
    <div className="pair">
      {['Skills', 'Equipment'].map((name, i) => (
        <button
          key={name}
          aria-pressed={gear === !!i}
          onClick={() => {
            setGear(!!i)
            first(0)
            second(0)
            pair([])
          }}
        >
          {name}
        </button>
      ))}
    </div>
  )
  if (!primary)
    return (
      <>
        {tabs}
        <p>No matching purchases available.</p>
      </>
    )
  const linked = (root: typeof primary) =>
    attachments(ownedSkills(s.build, root.ref), root.p).map((p) => <Skill key={p.name} p={p} />)
  const independent = primary.p.fn === 'Independent'
  const others = (gear ? items : pool).filter(
    (i) =>
      i.ref.independent === primary.ref.independent &&
      i.p !== primary.p &&
      (i.p.fn === 'Independent') === independent &&
      (!gear || canCombine(primary, i))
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
    const next = stepParty({ ...s, wealth: Math.max(s.wealth, quote.cost) }, action)
    const hasAttack = (party: Party) => inventory(party).some(({ p }) => p.labels.includes('Attack'))
    return { ...quote, lastAttack: hasAttack(s) && !hasAttack(next) }
  })
  const balance =
    q &&
    (s.wealth < q.cost
      ? 'Need ' + (q.cost - s.wealth) + ' more Wealth'
      : s.wealth - q.cost + ' Wealth after Fusion')
  return (
    <>
      {tabs}
      {!gear && (
        <p>
          Keep the primary. Sacrifice the secondary. Round the average BP up, then add 25. Each pair
          costs five times its primary’s Training fee and receives an Upgrade. Sacrificed Skills lose
          their marks.
        </p>
      )}
      {items.length > 0 && !eligible.length && (
        <p>Equipment Fusion requires two durable items on the same owner.</p>
      )}
      <div className={gear ? 'fusion-items' : undefined}>
        <label>
          {gear ? 'Keep' : 'Primary'}{' '}
          <select
            disabled={gear && pool.length === 1}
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
        {!gear && <Skill p={primary.p} />}
        {secondary && (
          <label>
            {gear ? 'Sacrifice' : 'Secondary'}{' '}
            <select
              disabled={gear && others.length === 1}
              value={b}
              onChange={(e) => {
                second(+e.target.value)
                pair([])
              }}
            >
              {options(others)}
            </select>
          </label>
        )}
      </div>
      {secondary && !gear && (
        <>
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
            {primary.p.displayName ?? primary.p.name} → {q.main.points} BP · {q.main.cost}¤
            {gear && <small>{balance}</small>}
          </h3>
          {q.inner.map((t) => (
            <p key={t.skill.name}>
              {t.skill.name} → {t.points} BP · {t.cost}¤ · Sacrifice {t.secondary}
              {trainingFee(s, t.skill) !== training(t.points) &&
                ' · Training ' + trainingFee(s, t.skill) + ' → ' + training(t.points) + ' Wealth'}
            </p>
          ))}
          {gear && q.main.cost > 5 * training(primary.p.points) && (
            <p>
              Fusion fee includes {q.main.cost - 5 * training(primary.p.points)}¤ for the increase in
              resale value.
            </p>
          )}
          {q.lastAttack && <p role="alert">This sacrifices your party’s last Attack.</p>}
          {!gear && training(primary.p.points) !== training(q.main.points) && (
            <p>
              Training · {training(primary.p.points)} → {training(q.main.points)} Wealth
            </p>
          )}
          <p>
            Lost permanently ·{' '}
            {[secondary.p.displayName ?? secondary.p.name, ...q.lost, ...q.flaws].join(', ')}
          </p>
          {(q.equipment.length > 0 || q.attached.length > 0) && (
            <p>Retained · {[...q.equipment, ...q.attached].join(', ')}</p>
          )}
          {!gear && <p>{balance}</p>}
          <Controls>
            <button
              className="gold"
              disabled={s.wealth < q.cost}
              onClick={() => {
                if (
                  confirm(
                    'Permanently sacrifice ' +
                      [secondary.p.displayName ?? secondary.p.name, ...q.lost].join(', ') +
                      (q.lastAttack ? ' (your last Attack)' : '') +
                      (gear ? ' for ' : ' and the listed losses for ') +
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
      {gear && secondary && (
        <details key={a + '-' + b}>
          <summary>Inspect Equipment</summary>
          <Skill p={primary.p} />
          {linked(primary)}
          <Skill p={secondary.p} />
          {linked(secondary)}
          <p>
            Average the two main Skills’ BP, round up and add 25. Only the kept item gets a Tag Upgrade.
            Its Equipment Tags stay fixed.
          </p>
        </details>
      )}
    </>
  )
}
export function Flaws({ j, send }: Screen) {
  const s = j.party
  const preview = reductionPreview(s)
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
        const weakened = attempt(() => preview(p)).value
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
  const [recipient, setRecipient] = useState('')
  const s = j.party
  const [alternate, setAlternate] = useState(false)
  const first = j.alternatives?.find((g) => g.recipient === recipient) ?? j.offer!
  const other = otherOffer(j, recipient || undefined)
  const a = alternate && other ? other : first
  const describe = (b: typeof first) =>
    b.type === 'awardSkill'
      ? b.skill.name
      : b.companion
        ? changeText(labelOf(b.tag), labelOf(b.companion))
        : tagText(labelOf(b.tag))
  function chooseOwner(name: string) {
    setRecipient(name)
    setAlternate(false)
  }
  const target = recipient ? (item(s, { name: recipient }).displayName ?? recipient) : j.identity.name
  const before = a.type === 'awardTag' ? item(s, a.skill) : undefined
  const after = a.type === 'awardTag' ? item(stepParty(s, a), a.skill) : undefined
  return (
    <>
      <h3>{j.message.replaceAll('¤', ' Wealth')}</h3>
      {j.alternatives && (
        <div className="picks" role="group" aria-label="Choose who gains a Skill">
          <button aria-pressed={!recipient} onClick={() => chooseOwner('')}>
            {j.identity.name} · Player
          </button>
          {j.alternatives.map((g) => (
            <button
              key={g.recipient}
              aria-pressed={recipient === g.recipient}
              onClick={() => chooseOwner(g.recipient!)}
            >
              {item(s, { name: g.recipient! }).displayName ?? g.recipient} · Independent
            </button>
          ))}
        </div>
      )}
      {other && (
        <div className="picks" role="group" aria-label="Choose one Reward">
          <button aria-pressed={!alternate} onClick={() => setAlternate(false)}>
            {describe(first)}
          </button>
          <button aria-pressed={alternate} onClick={() => setAlternate(true)}>
            {describe(other)}
          </button>
        </div>
      )}
      {a.type === 'awardSkill' ? (
        <>
          <Skill p={a.skill} />
          {a.independent && <h3>Companion Skill &amp; Weaknesses</h3>}
          {a.independent &&
            [...a.independent.skills, ...a.independent.flaws].map((p) => <Skill key={p.name} p={p} />)}
        </>
      ) : (
        <>
          <h3>
            {owner(a.skill)}Add {changeText(labelOf(a.tag), a.companion && labelOf(a.companion))}
            <small>+{after!.points - before!.points} BP included</small>
          </h3>
          <Skill p={after!} />
          {training(before!.points) !== training(after!.points) && (
            <p>
              Training · {training(before!.points)} → {training(after!.points)} Wealth
            </p>
          )}
          {strength(before!) !== strength(after!) ? (
            <p>
              {strength(before!)} → {strength(after!)}
            </p>
          ) : (
            after!.fn === 'Independent' && <p>{strength(after!)}</p>
          )}
        </>
      )}
      <Controls>
        <button onClick={() => send({ type: 'reward', accept: false })}>Decline Bonus</button>
        <button
          className="gold"
          onClick={() =>
            send({
              type: 'reward',
              accept: true,
              ...(recipient ? { recipient } : {}),
              ...(alternate && other ? { alternate: true as const } : {}),
            })
          }
        >
          {j.alternatives ? 'Give to ' + target : 'Accept Reward'}
        </button>
      </Controls>
    </>
  )
}
export function Evolve({ j, send }: Screen) {
  const { ref, tag, companion, title, appearance } = j.evolution!
  const p = item(j.party, ref)
  const before = j.looks['player/' + ref.name]
  return (
    <>
      <h3>Gained {changeText(tag, companion)}</h3>
      <Skill p={p} />
      <p>
        {appearance && modelOf(before) !== modelOf(appearance)
          ? 'Choose a name and form.'
          : 'Choose a name.'}{' '}
        Either way, the Skill keeps its new {companion ? 'Tags' : 'Tag'} and BP.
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
