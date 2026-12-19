import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, encode, journey, slot } from '../src/journey/journey.ts'
import { parseSave } from '../src/journey/saves.ts'
import { appearance, forms, modelOf } from '../src/encounters/cast.ts'
import { visit } from '../scripts/play-route.ts'
import { area } from '../src/world/travel.ts'

test('Import restores the native Journey decision and rejects incompatible saves', () => {
  const start = journey(0, 0)
  const field = advance(start, { type: 'explore', native: true })
  const encounter = visit(
    field,
    area(field).sites.findIndex((s) => s.type === 'enemy')
  )
  const raw = encode(encounter)
  const decoded = JSON.parse(raw)
  assert.equal(decoded.version, slot)
  const resumed = parseSave(raw)
  assert.ok(resumed.battle)
  assert.deepEqual(resumed.battle.next, encounter.battle!.next)
  assert.deepEqual(resumed.battle.cast, encounter.battle!.cast)
  assert.equal(encode(resumed), raw)
  for (const bad of [
    { version: 'journey-v10' },
    { generator: 'obsolete' },
    { history: [{ type: 'explore' }] },
  ]) {
    assert.throws(() => parseSave(JSON.stringify({ ...decoded, ...bad })))
  }
})

test('Every form resolves to a reviewed drawing and none can select a rejected variant', () => {
  const ids = new Set(forms.flatMap((f) => [0, 1].map((n) => modelOf(appearance(f, n, f.name)))))
  assert.deepEqual([...ids].sort(), [
    'A1',
    'A4',
    'B1',
    'B2',
    'B3',
    'B4',
    'C01',
    'C02',
    'C03',
    'C04',
    'C05',
    'C06',
    'C07',
    'C08',
    'C17',
    'C18',
    'C20',
  ])
})
