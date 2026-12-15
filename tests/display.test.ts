import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  fitScreen,
  nativePixels,
  tileOffset,
  zoneWidth,
  fieldWidth,
  fieldHeight,
} from '../src/pixels.ts'

test('Full landscape frames use the largest whole scale inside safe physical bounds', () => {
  assert.equal(fieldWidth, 340)
  assert.equal(fieldHeight, 270)
  assert.equal(zoneWidth * 5, fieldWidth)
  assert.equal(nativePixels.sidePanel[0] + nativePixels.battlefield[0], 960)
  const padding = { left: 17.25, top: 2.5, right: 7, bottom: 4 }
  for (const dpr of [1, 1.25, 1.5, 2, 2.625, 3, 4])
    for (const [width, height] of [
      [844, 390],
      [961, 542],
      [1366, 768],
      [1921, 1081],
      [2560, 1080],
      [1024, 768],
    ]) {
      const f = fitScreen(width, height, dpr, padding)
      const x = Math.ceil(padding.left * dpr),
        y = Math.ceil(padding.top * dpr)
      const w = Math.floor((width - padding.right) * dpr) - x,
        h = Math.floor((height - padding.bottom) * dpr) - y
      if (w < 960 || h < 540) {
        assert.equal(f.blocked, 'size')
        continue
      }
      assert.equal(f.blocked, null)
      assert.ok(Number.isInteger(f.scale) && f.scale >= 1)
      assert.equal(f.unit * dpr, 2 * f.scale)
      for (const [room, used, margin] of [
        [w, f.scale * 960, f.left - x],
        [h, f.scale * 540, f.top - y],
      ]) {
        assert.ok(Number.isInteger(margin) && margin >= 0)
        assert.ok([0, 1].includes(room - used - 2 * margin))
      }
      assert.ok(w < (f.scale + 1) * 960 || h < (f.scale + 1) * 540)
    }
})
test('Portrait, square, or undersized displays cannot play', () => {
  for (const [w, h] of [
    [390, 844],
    [1080, 1920],
    [1200, 1200],
  ])
    assert.equal(fitScreen(w, h, 3).blocked, 'portrait')
  for (const [w, h] of [
    [959, 540],
    [960, 539],
    [844, 390],
  ])
    assert.equal(fitScreen(w, h, 1).blocked, 'size')
  assert.equal(fitScreen(960, 540, 1).scale, 1)
  assert.equal(fitScreen(1920, 1080, 1).scale, 2)
  assert.equal(fitScreen(844, 390, 3).scale, 2)
})
test('Map taps follow the centered field at each scale', () => {
  for (const ratio of [2 / 3, 1, 2, 4]) {
    const box = { left: 33, top: 21, width: 340 * ratio, height: 270 * ratio }
    for (const [x, y] of [
      [0, 0],
      [-9, 7],
      [10, -8],
    ]) {
      const hit = tileOffset(box.left + (170 + 16 * x) * ratio, box.top + (135 + 16 * y) * ratio, box)
      assert.equal(hit.x, x)
      assert.equal(hit.y, y)
    }
  }
})
