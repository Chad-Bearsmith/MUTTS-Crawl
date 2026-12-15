import { availableArt, castArt, creatures } from '../src/creatures.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { battlePixels, arrangeZone, formation, feet, type Positions } from '../src/formation.ts'
import type { Unit } from '../src/engine.ts'
import { roster } from '../src/independent.ts'

test('all visible combatants have a distinct anchor inside their Combat Zone', () => {
  // Five zones for each duelist, plus a withdrawn state for each Independent Skill.
  const ids: Unit[] = [0, 1, ...roster]
  const pos = {} as Positions
  function place(index: number) {
    const id = ids[index]
    if (index < ids.length) {
      for (let z = typeof id === 'number' ? 1 : 0; z <= 5; z++) {
        pos[id] = z
        place(index + 1)
      }
      return
    }
    const slots = formation(pos)
    for (const [i, key] of ids.entries()) {
      const slot = slots[key]
      assert.equal(!!slot, !!pos[key])
      if (!slot) continue
      const { x, y, width, height } = slot
      assert.ok(width > 0 && height > 0)
      assert.ok(y <= 260 && y - height >= 48)
      assert.ok(Math.abs(x - (pos[key] - 0.5) * 74) + width / 2 <= 37)
      for (const other of ids.slice(0, i)) {
        const b = slots[other]
        if (!b) continue
        assert.ok(x !== b.x || y !== b.y)
      }
    }
  }
  place(0)
})

test('size and posture follow the artwork, including grounded Independent Skills', () => {
  const size = { width: 86, height: 74, airborne: false }
  const dragon = { id: 'dragon', size }
  const group = [dragon, ...['hero', 'foe1', 'foe2', 'foe3'].map((id) => ({ id, size }))]
  const alone = arrangeZone(2, [dragon]).get('dragon')!
  assert.equal(alone.width, 43)
  assert.equal(alone.y, feet)
  const packed = arrangeZone(2, group)
  assert.equal(packed.size, 5)
  assert.ok(packed.get('foe2')!.y > packed.get('dragon')!.y)
  for (const slot of packed.values()) assert.equal(slot.width, alone.width)
  const flying = arrangeZone(2, [{ ...dragon, size: { ...size, airborne: true } }]).get('dragon')!
  assert.ok(flying.width === 43 && flying.y < feet)
})

test('the shared art pool is available to both sides and exclusive entries stay on their side', () => {
  const enemies = availableArt('enemy'),
    skills = availableArt('independent')
  assert.ok(enemies.includes('pip') && skills.includes('pip'))
  assert.ok(enemies.includes('frog') && !skills.includes('frog'))
  assert.ok(skills.includes('cog') && !enemies.includes('cog'))
})

test('all device densities preserve square pixels and the same five zone spans', () => {
  for (const cssWidth of [303.1875, 370, 420, 768, 836, 1148])
    for (const dpr of [1, 1.25, 1.5, 2, 2.625, 3, 4]) {
      const { width, height, zoom } = battlePixels(cssWidth, dpr)
      assert.equal(width * 288, height * 370)
      assert.equal(width / 370, zoom)
      assert.equal(height / 288, zoom)
      assert.equal(width % 370, 0)
      assert.ok(Math.abs(width - Math.min(2220, cssWidth * dpr)) <= 185)
    }
})

test('cosmetic casts replay, draw from both pools and never repeat an allied silhouette', () => {
  const sampled = new Set()
  for (let i = 0; i < 512; i++) {
    const cast = castArt(i)
    assert.deepEqual(castArt(i), cast)
    assert.equal(cast[0], 'rowan')
    const enemy = cast[1]
    assert.ok(enemy !== 'rowan' && availableArt('enemy').includes(enemy))
    assert.equal(creatures[enemy].family, 'frog')
    const families = roster.map((id) => {
      const art = cast[id]
      assert.ok(art !== 'rowan' && availableArt('independent').includes(art))
      assert.notEqual(art, enemy)
      sampled.add(art)
      return creatures[art].family
    })
    assert.equal(new Set(families).size, roster.length)
  }
  assert.deepEqual(sampled, new Set(availableArt('independent')))
  assert.equal(castArt(36).cog, 'riverbell')
})

test('eight layered figures keep their double-density size and distinct baselines', () => {
  const group = Array.from({ length: 8 }, (_, id) => ({
    id,
    size: { width: 128, height: 122, airborne: false },
  }))
  const slots = [...arrangeZone(3, group).values()]
  assert.equal(new Set(slots.map((slot) => slot.y)).size, 8)
  for (const slot of slots)
    assert.ok(slot.width === 64 && slot.height === 61 && slot.y <= 260 && slot.y >= 110)
})
