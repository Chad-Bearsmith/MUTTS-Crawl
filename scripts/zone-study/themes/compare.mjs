import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
const dir = '.artifacts/themes/'
const read = (name) => JSON.parse(readFileSync(dir + name + '.json', 'utf8'))
const options = [0, 1, 2, 3].flatMap((i) => read('options-' + i))
assert.equal(options.length, 896)
const keys = Object.keys(options[0])
writeFileSync(
  dir + 'options.csv',
  keys + '\n' + options.map((x) => keys.map((k) => x[k]).join(',') + '\n').join('')
)
const counts = {}
for (const a of options) {
  const group = (counts[a.id + '/' + a.v] ??= {
    n: 0,
    numeric: 0,
    deploy: 0,
    wins: 0,
    plain: 0,
    flip: 0,
  })
  group.n++
  for (const k of ['numeric', 'deploy', 'plain', 'flip']) group[k] += Number(a[k])
  group.wins += Number(a.won)
}
for (const [key, rows] of Map.groupBy(
  options.filter((t) => t.v !== 'weir'),
  (x) => x.seed
)) {
  assert.equal(new Set(rows.map((r) => r.v)).size, 3)
  assert.equal(new Set(rows.map((r) => [r.plain, r.control].join('/'))).size, 1)
}
console.table(counts)
const csv = (name) =>
  readFileSync(dir + name + '.csv', 'utf8')
    .trim()
    .split('\n')
    .slice(1)
const first = csv('first-combat'),
  middle = csv('middle-combat'),
  final = csv('combat')
assert.equal(first.length, final.length)
assert.equal(middle.length, final.length)
for (const [i, line] of final.entries()) {
  const split = (s) => s.split(',')
  for (const row of [first[i], middle[i]]) {
    assert.deepEqual(split(row).slice(0, 7), split(line).slice(0, 7))
    assert.equal(split(row).at(-1), split(line).at(-1))
    assert.equal(split(row).at(-4), split(line).at(-4))
  }
  if (first[i] !== middle[i]) assert(['toll', 'valve', 'haul'].includes(split(line)[3]))
  if (middle[i] !== line) assert(['jet', 'signal'].includes(split(line)[3]))
}
assert.equal(read('combat').all.paid, 0)
assert(read('first-combat').all.paid > 0)
console.log('Matched all three passes over', final.length, 'sites.')
