import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateSkill } from '../src/rules/construction.ts'
import { tags, type Binding } from '../src/rules/library.ts'
import { members } from '../src/rules/combat.ts'
import { generateBuild } from '../src/rules/build.ts'
import { deploy, refresh, finishScene } from '../src/rules/runtime.ts'
import { reduce } from '../src/rules/conditions.ts'
import type { Notice } from '../src/rules/flaws.ts'

function group(binding: Binding) {
  const b = generateBuild(0)
  const names = ['Cog', 'Pip']
  for (const name of names) {
    b.skills.push(generateSkill(1, { name, required: ['function.independent', 'independent.summon'] }))
    b.independent.push({ ownerSkill: name, skills: [], flaws: [] })
  }
  b.skills.push(
    generateSkill(1, {
      purpose: 'Flaw',
      name: 'Mist',
      required: ['bane.blind', binding],
      context: { skills: ['Starfall'], independents: names, summons: names, customBanes: ['Ash'] },
    })
  )
  return members('PC', b, true)
}
test('Flaw Tags · event growth, activation, inherited copies and Permanent cover the full published set', () => {
  const checked = new Set<string>()
  function make(id: string, b: Omit<Binding, 'id'> = {}) {
    checked.add('flaw.' + id)
    return group({ id: 'flaw.' + id, ...b })
  }
  const notices: [string, Notice, string?][] = [
    ['n-on-damage', { type: 'receive', kind: 'Damage', labels: ['Fire'], success: true }],
    ['n-on-bane', { type: 'receive', kind: 'Bane', labels: ['Blind'], success: true }],
    ['n-on-boon', { type: 'receive', kind: 'Boon', labels: ['Hidden'], success: true }],
    ['n-on-x', { type: 'receive', kind: 'Damage', labels: ['Fire'], success: true }, 'Fire'],
    ['n-when-x', { type: 'use', labels: ['Starfall'] }, 'Starfall'],
    ['n-when-success', { type: 'resolve', labels: ['Starfall'], success: true }],
    ['n-when-failure', { type: 'resolve', labels: ['Starfall'], success: false }],
    ['n-when-x-success', { type: 'resolve', labels: ['Starfall'], success: true }, 'Starfall'],
    ['n-when-x-failure', { type: 'resolve', labels: ['Starfall'], success: false }, 'Starfall'],
  ]
  for (const [id, notice, x] of notices) {
    const [u] = make(id, { n: 5, x })
    const c = u.conditions.find((c) => c.origin === 'Mist')!,
      start = c.magnitude
    refresh(u, [{ ...notice, type: 'summon' }])
    assert.equal(c.magnitude, start, id)
    refresh(u, [notice])
    assert.equal(c.magnitude, start + 5, id)
    finishScene(u)
    assert.equal(c.magnitude, start)
  }
  for (const id of ['n-when-summon', 'n-when-summon-x']) {
    const [u, cog, pip] = make(id, { n: 5, x: id.endsWith('-x') ? 'Cog' : undefined })
    const c = u.conditions.find((c) => c.origin === 'Mist')!,
      start = c.magnitude
    u.zone = 2
    deploy(u, cog, 2, 1, 0, true)
    assert.equal(c.magnitude, start + 5)
    deploy(u, pip, undefined, 1, 0, true)
    deploy(u, pip, 2, 3, 1)
    assert.equal(c.magnitude, start + (id.endsWith('-x') ? 5 : 10))
  }
  for (const id of [
    'if-x',
    'if-not-x',
    'if-not-wounded',
    'if-wounded',
    'if-not-defeated',
    'if-defeated',
    'under-n-10-wounded',
    'over-n-10-wounded',
  ]) {
    const [u] = make(id, id.endsWith('-x') ? { x: 'Ash' } : id.includes('10') ? { n: 5 } : {})
    const c = u.conditions.find((c) => c.origin === 'Mist')!
    const startsOff = !id.includes('not') && !id.startsWith('under')
    assert.equal(c.inactive, startsOff, id)
    u.conditions.push({ kind: 'Bane', label: 'Z', x: 'Ash', magnitude: 1 })
    u.damage = u.threshold
    u.defeated = true
    refresh(u)
    assert.equal(c.inactive, !startsOff, id)
  }
  for (const id of ['inherited', 'inherited-only']) {
    const [u, a, b] = make(id)
    assert.equal(
      u.conditions.some((c) => c.origin === 'Mist'),
      id === 'inherited'
    )
    const initial = b.conditions.find((c) => c.origin === 'Mist')!.magnitude
    reduce(a.conditions, 'Bane', 'Blind', 2)
    assert.equal(b.conditions.find((c) => c.origin === 'Mist')!.magnitude, initial)
    assert.equal(a.conditions.find((c) => c.origin === 'Mist')!.magnitude, initial - 2)
  }
  const [u] = make('permanent')
  const c = u.conditions.find((c) => c.origin === 'Mist')!,
    before = c.magnitude
  reduce(u.conditions, 'Bane', 'Blind', 100)
  assert.equal(c.magnitude, before)
  assert.deepEqual(
    tags.filter((t) => t.category === 'Flaw' && !checked.has(t.id)),
    []
  )
})
