import { member } from '../src/encounters/decisions.ts'
export function pick({ combat: c, next: { title, options } }) {
  const player = member(c, 'player')
  const beacon = c.objectives.find((g) => g.kind === 'task')
  const first = (type) => options.find((o) => o.cmd.type === type)
  const placement = options.find((o) => o.cmd.type === 'deploy' && o.cmd.zone === (beacon?.zone ?? 2))
  const defense =
    title === 'Reaction' &&
    c.state.stack.at(-1).event.initial >= 0 &&
    options.find((o) => o.skill?.labels.includes('Defend'))
  const attack = options.find(
    (o) =>
      o.skill?.labels.includes('Attack') &&
      o.target?.startsWith('enemy') &&
      !o.cmd.choice.delayUntil &&
      !member(c, o.target).defeated
  )
  const heal =
    player.damage > player.threshold * 0.55 &&
    options.find((o) => o.skill?.labels.includes('Recover') && o.target === 'player')
  const approach = options.find(
    (o) =>
      o.cmd.type === 'move' &&
      o.cmd.id === 'player' &&
      (beacon
        ? Math.abs(o.cmd.zone - beacon.zone) < Math.abs(player.zone - beacon.zone)
        : c.state.field.some(
            (t) =>
              !t.allied && !t.defeated && Math.abs(o.cmd.zone - t.zone) < Math.abs(player.zone - t.zone)
          ))
  )
  return (
    placement ||
    first('deploy') ||
    first('accept') ||
    first('critical') ||
    first('task') ||
    defense ||
    first('pass') ||
    (beacon && approach) ||
    heal ||
    attack ||
    approach ||
    first('end') ||
    options[0]
  )
}
