import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { generateBuild } from '../../src/rules/starters.ts'
import { design } from '../review37/design.mjs'
import { rows } from '../review37/results.mjs'
import { fight } from './sim.mjs'
export const read = (f) =>
  readFileSync('.artifacts/' + f + '.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map((s) => JSON.parse(s))
if (import.meta.main) {
  const fold = +process.argv[2],
    a = read('review37/return-' + fold),
    b = read('review37/new-' + fold)
  const list = rows(5, fold).filter((r) => !r.brief.study[0])
  assert.equal(list.length, a.length)
  for (const [i, r] of list.entries()) {
    const { ps, index, es, seed, policy, plan, role } = r
    for (const check of [a[i], b[i]]) assert.deepEqual([check.seed, check.policy], [seed, policy])
    const result = fight(generateBuild(ps, index), design(es).build, seed, policy)
    assert.equal(result.win, 0)
    for (const [k, v] of Object.entries(r.events)) assert.equal(result.events[k], v)
    console.log(
      JSON.stringify({
        ps,
        index,
        es,
        seed,
        policy,
        plan,
        role,
        fold,
        events: result.events,
        key: a[i].key,
        fresh: b[i].fresh,
        base: [a[i].outcomes[0], b[i].second[0]],
        approved: [b[i].retry, b[i].second[1]],
        old: b[i].family,
        oldTag: b[i].tag,
      })
    )
  }
}
