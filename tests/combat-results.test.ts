import { test } from 'node:test'
import assert from 'node:assert/strict'
import { journey, advance, encode, restore } from '../src/journey/journey.ts'
import { forecast } from '../src/encounters/journal.ts'
import { play, type Beat } from '../src/encounters/run.ts'
import { visit } from '../scripts/play-route.ts'
import { pick } from '../scripts/policy.ts'

test('Confirmation is presentation only, including blocked hits and an interrupted enemy turn', () => {
  // Recorded 0.8.11 purchases and decisions use the original Journey generator.
  let j = visit(journey(2, 2, undefined, true), 8)
  for (let i = 0; i < 60 && j.battle!.next.title !== 'Reaction'; i++) {
    const b = j.battle!
    j = advance(j, { type: 'pick', index: b.next.options.indexOf(pick(b)) })
  }
  const b = j.battle!
  assert.equal(b.next.title, 'Reaction')
  const before = structuredClone(b.combat)
  const [incoming] = forecast(b.combat)
  assert.deepEqual([incoming.value, incoming.modifiers], [59, ['Bane · [Amplify Acid] 4']])
  const beats: Beat[] = []
  const shown = play(b, 0, beats)
  assert.deepEqual(b.combat, before)
  const same = advance(j, { type: 'pick', index: 0 })
  assert.deepEqual(shown, same.battle)
  const confirmations = beats.filter((x) => x.confirm)
  assert.deepEqual(
    confirmations.map((x) => x.combat.state.field[0].damage),
    [23, 77, 106]
  )
  assert.equal(confirmations[0].log.at(-1)?.title, 'Fold the Wings')
  assert.equal(confirmations[0].log.at(-1)?.results[0].value, 54)
  assert.equal(confirmations[0].entry.results[0].value, 5)
  assert.equal(confirmations[1].entry.changes.filter((t) => t.kind === 'Boon' && t.activated).length, 3)
  for (let i = 0; i < confirmations.length; i++) {
    const review = confirmations.slice(i)
    const json = encode({ ...same, battle: { ...shown, review } })
    const loaded = restore(json)
    assert.deepEqual(loaded.battle?.review, review)
    assert.deepEqual(loaded.history, same.history)
    assert.deepEqual(loaded.battle?.combat, shown.combat)
    assert.equal(encode(loaded), json)
  }
  const raw = JSON.parse(encode(same))
  for (const unread of [-1, 0, 0.5, 4, '2', true]) {
    assert.throws(() => restore(JSON.stringify({ ...raw, unread })), /result position/)
  }
  const second = play(b, 1)
  const blocked: Beat[] = []
  play(second, 0, blocked)
  const hit = blocked.find((t) => t.confirm)!
  assert.equal(hit.entry.results[0].success, false)
  assert.equal(hit.combat.state.field[0].damage, 77)
})
