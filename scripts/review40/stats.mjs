import { readFileSync } from 'node:fs'
export function load(arm) {
  return (['first', 'repeat'].includes(arm) ? [0, 1, 2] : [0, 1, 2, 'extra'])
    .flatMap((k) =>
      readFileSync('.artifacts/review40/' + arm + '.' + k, 'utf8')
        .trim()
        .split('\n')
        .filter(Boolean)
        .map((s) => JSON.parse(s))
    )
    .sort((a, b) => a.i - b.i)
}
export function totals(list) {
  const r = { n: list.length }
  for (const k of [
    'offers',
    'used',
    'helped',
    'plus',
    'shield',
    'heal',
    'boon',
    'clean',
    'target',
    'hurt',
    'weak',
    'lost',
    'paid',
    'shared',
    'separated',
    'won',
  ])
    r[k] = list.filter((x) => x[k] > 0).length
  for (const k of ['plus', 'shield', 'heal', 'used', 'paid', 'weak', 'rounds'])
    r['sum' + k] = list.reduce((s, x) => s + x[k], 0)
  return r
}
if (import.meta.main)
  for (const arm of process.argv.slice(2)) {
    const list = load(arm)
    console.log(
      arm,
      ' n offers used helped +dmg protect heal buff clean target hurt exposed lost paid shared apart won | sum dmg protect heal use paid exposed rounds'
    )
    for (const [key, L] of Object.entries({
      ...Object.groupBy(list, (x) => x.role),
      Starter: list.filter((x) => x.i < 512),
      Reward: list.filter((x) => x.i >= 512),
    }))
      console.log(key.padEnd(18), Object.values(totals(L)).join(' '))
  }
