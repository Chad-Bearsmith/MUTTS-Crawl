import { availableArt } from '../src/creatures.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { arrangeZone, formation, feet, type Positions } from '../src/formation.ts'
import type { Unit } from '../src/engine.ts'
import { roster } from '../src/independent.ts'

test('all visible combatants have separate space inside their Combat Zone', () => {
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
      assert.ok(y <= feet && y - height >= 60)
      assert.ok(Math.abs(x - (pos[key] - 0.5) * 96) + width / 2 <= 48)
      for (const other of ids.slice(0, i)) {
        const b = slots[other]
        if (!b) continue
        assert.ok(Math.abs(x - b.x) > (width + b.width) / 2 || y < b.y - b.height || b.y < y - height)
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
  assert.equal(alone.width, 86)
  assert.equal(alone.y, feet)
  const packed = arrangeZone(2, group)
  assert.equal(packed.size, 5)
  assert.ok(packed.get('foe2')!.y < feet - packed.get('dragon')!.height)
  const flying = arrangeZone(2, [{ ...dragon, size: { ...size, airborne: true } }]).get('dragon')!
  assert.ok(flying.width > 60 && flying.y < feet)
})

test('the shared art pool is available to both sides and exclusive entries stay on their side', () => {
  const enemies = availableArt('enemy'),
    skills = availableArt('independent')
  assert.ok(enemies.includes('pip') && skills.includes('pip'))
  assert.ok(enemies.includes('frog') && !skills.includes('frog'))
  assert.ok(skills.includes('cog') && !enemies.includes('cog'))
})
