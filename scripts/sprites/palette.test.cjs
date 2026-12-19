const test = require('node:test')
const assert = require('node:assert/strict')
const { PNG } = require('pngjs')
const {
  compile,
  isolate,
  hash,
  lab,
  inspectMaterials,
  reviewMaterials,
  compileOptions,
  nearby,
  smallPatches,
  focusStrip,
  regionPixels,
  checkRegions,
} = require('./palette.cjs')

function sample() {
  const frame = new PNG({ width: 128, height: 128 })
  const map = new PNG({ width: 128, height: 128 })
  for (let p = 0; p < frame.data.length; p += 4) map.data[p + 3] = 255
  for (let y = 60; y < 69; y++)
    for (let x = 60; x < 69; x++) {
      frame.data.writeUInt32BE(0x86593fff, 4 * (128 * y + x))
    }
  const pos = 4 * (64 * 128 + 64)
  map.data.writeUInt32BE(0x36f7cbff, pos)
  return { frame, map, pos }
}
const ramps = { '36f7cb': ['182944', '41aa93', 'd2efc4'] }
function args({ frame, map }, materials = ramps, origin = [32, 32]) {
  const f = PNG.sync.write(frame),
    m = PNG.sync.write(map)
  return [f, hash(f), m, hash(m), materials, origin]
}
test('only the marked pixel changes, even when the same color is used elsewhere', () => {
  const src = sample()
  const { frame, portrait } = compile(...args(src))
  const { pos } = src
  assert.equal(portrait.data.readUInt32BE((32 * 64 + 32) * 4), frame.data.readUInt32BE(pos))
  const old = src.frame.data.subarray(pos, pos + 3),
    fresh = frame.data.subarray(pos, pos + 3)
  assert(!old.equals(fresh))
  assert(Math.abs(lab(old)[0] - lab(fresh)[0]) < 0.003)
  frame.data.set(old, pos)
  assert.deepEqual(frame.data, src.frame.data)
})
test('a changed source or material map requires another review', () => {
  const input = args(sample())
  for (const i of [1, 3]) {
    const bad = input.slice()
    bad[i] = 'stale'
    assert.throws(() => compile(...bad), /changed/)
  }
})
test('reject outline, transparency, spill and nonbinary source pixels', () => {
  for (const x of [60, 59]) {
    const s = sample()
    s.map.data.writeUInt32BE(0x36f7cbff, (64 * 128 + x) * 4)
    assert.throws(() => compile(...args(s)), /silhouette/)
  }
  const s = sample()
  s.frame.data[3] = 128
  assert.throws(() => compile(...args(s)), /binary/)
  const t = sample()
  t.map.data[t.pos + 3] = 0
  assert.throws(() => compile(...args(t)))
})
test('reject unbound materials, reversed ramps and invalid headshots', () => {
  assert.throws(() => compile(...args(sample(), {})), /unknown material/)
  assert.throws(() => compile(...args(sample(), { ...ramps, abcdef: ramps['36f7cb'] })), /unused ramp/)
  assert.throws(() => compile(...args(sample(), { '36f7cb': ['eeeaaa', '592f22'] })), /dark to light/)
  assert.throws(() => compile(...args(sample(), ramps, [32, 65])))
})
const pointChecks = {
  regions: { cheek: ['36f7cb', 64, '64'], iris: ['000000', 64, '63'] },
  landmarks: { cheek: [[64, 64, '36f7cb']], iris: [[63, 64, '000000']] },
  reviewed: {},
}
test('an isolated tint needs review even if the mask hash is current', () => {
  const src = sample(),
    [bytes, source, map, mask, materials, portraitOrigin] = args(src)
  const b = { source, mask, portraitOrigin, options: [{ materials }], ...pointChecks }
  assert.throws(() => compileOptions(bytes, map, b), /unreviewed/)
  const { frame } = compile(...args(src))
  const notes = inspectMaterials(src.frame, src.map, [frame])
  assert.equal(notes.filter((n) => n.startsWith('seam')).length, 8)
  assert(notes.includes('speck 64,64'))
  const reviewed = { 'Single stud': notes }
  assert.deepEqual(compileOptions(bytes, map, { ...b, reviewed }).findings, notes)
  assert.throws(
    () => compileOptions(bytes, map, { ...b, reviewed: { 'Single stud': [...notes, 'hole 65,65'] } }),
    /stale/
  )
})
test('a missed pixel and a swapped material fail even with new checksums', () => {
  for (const wrong of [0x000000ff, 0xfa49beff]) {
    const src = sample()
    for (let y = 63; y <= 65; y++)
      for (let x = 63; x <= 65; x++) src.map.data.writeUInt32BE(0x36f7cbff, 4 * (x + 128 * y))
    src.map.data.writeUInt32BE(wrong, src.pos)
    const mats = wrong === 255 ? ramps : { ...ramps, fa49be: ['5e283c', 'ed9455'] }
    const { frame } = compile(...args(src, mats))
    const notes = inspectMaterials(src.frame, src.map, [frame])
    assert(notes.includes(wrong === 255 ? 'hole 64,64' : 'speck 64,64'))
    assert.throws(() => reviewMaterials(src.frame, src.map, [frame], pointChecks), /cheek at 64,64/)
  }
})
test('protected details and output pixels are checked independently', () => {
  const src = sample(),
    { frame } = compile(...args(src))
  const changed = PNG.sync.read(PNG.sync.write(frame))
  changed.data[src.pos - 4]++
  assert.throws(() => inspectMaterials(src.frame, src.map, [frame, changed]), /spill at 63,64/)
  const bad = sample()
  bad.map.data.writeUInt32BE(0x36f7cbff, bad.pos - 4)
  const next = compile(...args(bad)).frame
  assert.throws(() => reviewMaterials(bad.frame, bad.map, [next], pointChecks), /iris at 63,64/)
  assert(inspectMaterials(src.frame, src.map, [frame, src.frame]).includes('unchanged 64,64'))
})
test('inspection separates materials even when source colors are identical', () => {
  const { frame, map, pos } = sample()
  const swatch = isolate(frame, map, '36f7cb'),
    reserved = isolate(frame, map, '000000')
  for (let i = 0; i < frame.data.length; i += 4) {
    const src = frame.data.readUInt32BE(i)
    assert.equal(swatch.data.readUInt32BE(i), !src || i === pos ? src : 0x231d2aff)
    assert.equal(reserved.data.readUInt32BE(i), i === pos ? 0x231d2aff : src)
  }
})
test('a whole disconnected fold can be wrong without a seam or isolated pixel', () => {
  const { frame, map } = sample()
  for (let y = 60; y <= 68; y++)
    for (let x = 60; x <= 68; x++) {
      if (x === 60 || x === 68 || y === 60 || y === 68)
        frame.data.writeUInt32BE(0x150b27ff, 4 * (x + y * 128))
    }
  for (let y = 61; y <= 67; y++) {
    for (let x = 61; x <= 67; x++) {
      const p = 4 * (x + y * 128)
      if (x < 65) map.data.writeUInt32BE(0x36f7cbff, p)
      else if (x === 65) frame.data.writeUInt32BE(0x150b27ff, p)
    }
  }
  const result = compile(...args({ frame, map })).frame
  const notes = inspectMaterials(frame, map, [result])
  assert(notes.every((note) => note.startsWith('swatch ')))
  assert(notes.includes('swatch 67,64'))
  assert.deepEqual(nearby(frame, map).length, 14)
  const regions = {
    scarf: ['36f7cb', 61, Array(7).fill('61-64,66-67').join(' ')],
    separator: ['000000', 64, '65'],
  }
  assert.throws(() => checkRegions(frame, map, regions), /scarf at 66,61/)
  for (let y = 61; y <= 67; y++)
    for (let x = 66; x <= 67; x++) map.data.writeUInt32BE(0x36f7cbff, 4 * (x + y * 128))
  assert.equal(checkRegions(frame, map, regions), 43)
  assert.deepEqual(nearby(frame, map), [])
})
test('a cluster of accidental tint on a protected feature raises a diagnostic', () => {
  const { frame, map, pos } = sample()
  map.data.writeUInt32BE(0x36f7cbff, pos + 4)
  assert.deepEqual(nearby(frame, map), ['swatch 64,64', 'swatch 65,64'])
  const regs = { trim: ['36f7cb', 64, '64'], eye: ['000000', 64, '65-66'] }
  assert.throws(() => checkRegions(frame, map, regs), /eye at 65,64/)
})
test('samples at the canvas edge cannot pick up the next row as a neighbor', () => {
  const { frame, map } = sample()
  for (let y = 60; y < 69; y++)
    for (const x of [0, 1, 127]) {
      const p = 4 * (x + y * 128)
      frame.data.writeUInt32BE(0x86593fff, p)
      if (x === 0 && (y === 62 || y === 63)) map.data.writeUInt32BE(0x36f7cbff, p)
    }
  for (let y = 60; y < 69; y++)
    for (let x = 2; x <= 6; x++) frame.data.writeUInt32BE(0x86593fff, 4 * (x + y * 128))
  assert.deepEqual(nearby(frame, map), [])
})
test('malformed, overlapping or empty feature evidence cannot pass', () => {
  const { frame, map } = sample()
  for (const span of ['62-60', '64,64', '129', '.', 'x', '-1', '5-128', '1  3'])
    assert.throws(() => regionPixels({ eye: ['000000', 64, span] }))
  assert.throws(() => regionPixels({ eye: ['000000', 127, '63 64'] }), /invalid rows/)
  assert.throws(() => regionPixels({}), /missing/)
  assert.throws(() => checkRegions(frame, map, { pupil: ['000000', 3, '1'] }), /outside/)
  assert.throws(() => checkRegions(frame, map, { only: ['000000', 64, '63'] }), /missing material/)
})
test('low-chroma feather shadows can cross material codes without a color match', () => {
  const { frame, map, pos } = sample()
  for (let y = 60; y <= 68; y++)
    for (let x = 60; x <= 68; x++) frame.data.writeUInt32BE(0x474849ff, 4 * (128 * y + x))
  const copy = Buffer.from(map.data)
  assert.deepEqual(nearby(frame, map), ['gray 64,64'])
  assert(map.data.equals(copy))
  // A gold swatch is outside the neutral comparison pool.
  frame.data.writeUInt32BE(0xe7ad43ff, pos)
  assert.deepEqual(nearby(frame, map), [])
})
test('patches use eight neighbors and distinguish gold trim from the fold behind it', () => {
  const { map, pos } = sample()
  const put = (x, y, code) => map.data.writeUInt32BE(code, 4 * (128 * y + x))
  put(65, 65, 0x36f7cbff)
  put(65, 64, 0xfa49beff)
  put(66, 64, 0xfa49beff)
  put(127, 60, 0xfa49beff)
  put(0, 61, 0xfa49beff)
  assert.deepEqual(smallPatches(map), [
    {
      code: '36f7cb',
      pixels: [
        [64, 64],
        [65, 65],
      ],
    },
    {
      code: 'fa49be',
      pixels: [
        [65, 64],
        [66, 64],
      ],
    },
  ])
  map.data.writeUInt32BE(255, pos)
  assert.equal(smallPatches(map).length, 1)
})
test('a small patch cannot move by a pixel under the same review note', () => {
  const { frame, map, pos } = sample()
  const opts = { landmarks: pointChecks.landmarks, regions: pointChecks.regions }
  const get = () => [compile(...args({ frame, map })).frame]
  map.data.writeUInt32BE(0x36f7cbff, pos + 4)
  const notes = inspectMaterials(frame, map, get())
  const checks = { ...opts, reviewed: { fold: notes } }
  assert(notes.includes('patch 36f7cb 64,64 65,64'))
  reviewMaterials(frame, map, get(), checks)
  map.data.writeUInt32BE(255, pos + 4)
  map.data.writeUInt32BE(0x36f7cbff, pos + 512)
  assert.throws(() => reviewMaterials(frame, map, get(), checks), /unreviewed or stale/)
})
test('the patch size limit is inclusive and a long diagonal stays connected', () => {
  const { map } = sample()
  for (let i = 1; i <= 15; i++) map.data.writeUInt32BE(0x36f7cbff, 4 * (128 + 1) * (64 + i))
  assert.equal(smallPatches(map)[0].pixels.length, 16)
  map.data.writeUInt32BE(0x36f7cbff, 4 * (128 + 1) * 80)
  assert.deepEqual(smallPatches(map), [])
})
test('review overlays preserve original and output bytes and mark only requested pixels', () => {
  const { frame, map, pos } = sample()
  const next = compile(...args({ frame, map })).frame
  const strip = focusStrip(frame, [next], [[64, 64]])
  assert.equal(strip.width, 384)
  for (const [i, expected] of [frame, frame, next].entries()) {
    const cell = new PNG({ width: 128, height: 128 })
    PNG.bitblt(strip, cell, 128 * i, 0, 128, 128, 0, 0)
    if (i === 1) {
      assert.equal(cell.data.readUInt32BE(pos), 0x00ffcdff)
      cell.data.writeUInt32BE(frame.data.readUInt32BE(pos), pos)
    }
    assert(cell.data.equals(expected.data))
  }
  assert.throws(() => focusStrip(frame, [next], [[128, 0]]))
  assert.throws(() => focusStrip(frame, [next], [[0, 0]]))
})
