import type { Run } from '../src/encounters/run.ts'
import type { Input } from '../src/rules/combat.ts'
import { member } from '../src/encounters/decisions.ts'
export function pick({ combat: c, next: { title, options } }: Run) {
  const player = member(c, 'player')
  const first = (type: Input['type']) => options.find((o) => o.cmd.type === type)
  const placement = options.find((o) => o.cmd.type === 'deploy' && o.cmd.zone === 2)
  const defense =
    title === 'Reaction' &&
    (c.state.stack.at(-1)?.event.initial ?? -1) >= 0 &&
    options.find((o) => o.skill?.labels.includes('Defend'))
  const attack = options.find(
    (o) =>
      o.skill?.labels.includes('Attack') &&
      o.target?.startsWith('enemy') &&
      o.cmd.type === 'use' &&
      !o.cmd.choice.delayUntil &&
      !member(c, o.target).defeated
  )
  const heal =
    player.damage > player.threshold * 0.55 &&
    options.find((o) => o.skill?.labels.includes('Recover') && o.target === 'player')
  const approach = options.find(
    ({ cmd }) =>
      cmd.type === 'move' &&
      cmd.id === 'player' &&
      c.state.field.some(
        (t) => !t.allied && !t.defeated && Math.abs(cmd.zone - t.zone) < Math.abs(player.zone - t.zone)
      )
  )
  return (
    placement ||
    first('deploy') ||
    first('accept') ||
    first('critical') ||
    defense ||
    first('pass') ||
    heal ||
    attack ||
    approach ||
    first('end') ||
    options[0]
  )
}
