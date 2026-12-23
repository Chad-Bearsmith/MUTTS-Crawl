import { lossText } from '../journey/spoils.ts'
import { Skill } from '../encounters/Info.tsx'
import { regenerates } from '../rules/party.ts'
import { Controls, type Screen } from '../journey/Services.tsx'
import { limited, memberName, options, recovery, scenes } from './downtime.ts'
import { canRest, recoveryChoices } from './activityChoices.ts'

export function Downtime({ j, send }: Screen) {
  const c = j.camp,
    s = j.party,
    n = j.dungeon!.scenes
  if (!c)
    return (
      <>
        <h3>
          {scenes - n} of {scenes} Scenes Left
        </h3>
        <p>
          One activity each, in any order. If wounded, Rest to roll Health. A Critical Failure increases
          Damage Value and can cause Defeat.
        </p>
        <p>
          Or choose a Recovery Skill. Unlimited recovery heals eligible targets fully. Limited uses cost
          resources and roll each time. Active [Passive] [Regenerate] resolves at scene end.
        </p>
        {s.field.map((u) => (
          <p key={u.id}>
            {u.id === 'player' ? j.identity.name : memberName(u)} · Damage Value {u.damage} /{' '}
            {u.threshold}
          </p>
        ))}
        <Controls>
          <button className="gold" onClick={() => send({ type: 'beginCamp' })}>
            Begin Downtime Scene
          </button>
        </Controls>
      </>
    )
  const log = (
    <div role="status">
      {c.log.slice(-4).map((line, i) => (
        <p key={i}>{line}</p>
      ))}
      {c.log.length > 4 && (
        <details>
          <summary>Earlier Results</summary>
          {c.log.slice(0, -4).map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </details>
      )}
    </div>
  )
  if (c.offer)
    return (
      <>
        <h3>Defeated · Death or Consequence</h3>
        {log}
        <p>
          Accept the Flaw and return to town to Rest. {lossText(j) && 'You lose ' + lossText(j) + '. '}
          Death ends the Journey.
        </p>
        <Skill p={c.offer} previous={s.build.skills.find((p) => p.name === c.offer!.name)} />
        <Controls>
          <button className="gold" onClick={() => send({ type: 'campDefeat', choice: 'consequence' })}>
            Accept Consequence
          </button>
          <button
            onClick={() => {
              if (confirm('End this Journey permanently?')) send({ type: 'campDefeat', choice: 'death' })
            }}
          >
            Death
          </button>
        </Controls>
      </>
    )
  if (c.critical) {
    const { double } = recoveryChoices(j)
    return (
      <>
        <h3>Critical Success · {c.critical.action.skill}</h3>
        <p>
          Rolled {c.critical.die} · {c.critical.degrees} Degrees of Success
        </p>
        <Controls>
          {double && (
            <button onClick={() => send({ type: 'campCritical', choice: 'double' })}>
              Double Degrees
            </button>
          )}
          <button onClick={() => send({ type: 'campCritical', choice: 'flair' })}>
            Advantage on Next Skill Roll
          </button>
        </Controls>
      </>
    )
  }
  return (
    <>
      <h3>
        Scene {n} / {scenes}
      </h3>
      {log}
      {s.marks.length > 0 && (
        <details>
          <summary>Marked for Improvement</summary>
          {s.marks.map((m) => (
            <p key={JSON.stringify(m)}>
              {m.independent ?? j.identity.name} · {m.name}
            </p>
          ))}
        </details>
      )}
      {s.field.map((u) => {
        const actor = u.id,
          used = c.used[actor]
        return (
          <section key={actor}>
            <h3>
              {u.id === 'player' ? j.identity.name : memberName(u)}{' '}
              <small>
                Damage Value {u.damage} / {u.threshold}
              </small>
            </h3>
            {used === undefined && canRest(u) && (
              <button onClick={() => send({ type: 'activity', actor })}>Rest · Roll Health</button>
            )}
            {used !== undefined && <p>{used ? 'Chosen Skill · ' + used : 'Activity complete.'}</p>}
            {u.catalog.map(({ purchase: p, uses }) => {
              const skill = p.name
              if (p.fn === 'Passive' && p.labels.includes('Regenerate')) {
                const effect = u.conditions.find((t) => t.origin === skill && t.label === 'Regenerate')
                return (
                  <div key={skill}>
                    <Skill p={p} />
                    <p>{regenerates(u, skill) ? 'Active' : 'Inactive'} · Checked at Scene End</p>
                    {p.labels.includes('Activated') && (
                      <button
                        onClick={() =>
                          send({ type: 'toggleRegen', actor, skill, enable: !!effect?.off })
                        }
                      >
                        {effect?.off ? 'Activate' : 'Deactivate'} Regenerate
                      </button>
                    )}
                  </div>
                )
              }
              if (!recovery(p) || (used !== undefined && used !== skill)) return null
              const groups = options(s, actor, skill)
              const limit = p.bindings.find((b) => b.id === 'reward.uses')?.n
              const charges = p.bindings.find((b) => b.id === 'restriction.charges')?.n
              return (
                <div key={skill}>
                  <Skill p={p} />
                  {limit && (
                    <p>
                      {limit - uses.permanent} {limit - uses.permanent === 1 ? 'Use' : 'Uses'} Remaining
                    </p>
                  )}
                  {charges && (
                    <p>
                      {charges - uses.count} {charges - uses.count === 1 ? 'Charge' : 'Charges'}{' '}
                      Remaining
                    </p>
                  )}
                  {!groups.length && <p>No eligible wounded target or requirements unmet.</p>}
                  {groups.map((targets) => {
                    const names = targets
                      .map((id) =>
                        id === 'player' ? j.identity.name : memberName(s.field.find((v) => v.id === id)!)
                      )
                      .join(', ')
                    return (
                      <button
                        key={JSON.stringify(targets)}
                        onClick={() => {
                          if (
                            !limited(p) ||
                            confirm(
                              'Use ' +
                                skill +
                                ' on ' +
                                names +
                                ' once and pay the listed costs, even on failure?'
                            )
                          )
                            send({ type: 'activity', actor, skill, targets })
                        }}
                      >
                        {limited(p) ? 'Roll Once' : 'Fully Recover'} · {names}
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </section>
        )
      })}
      <Controls>
        <button
          className="gold"
          onClick={() => {
            if (
              s.field.every((u) => u.id in c.used) ||
              confirm('End the scene and skip any unused activities?')
            )
              send({ type: 'endCamp' })
          }}
        >
          End Scene
        </button>
      </Controls>
    </>
  )
}
