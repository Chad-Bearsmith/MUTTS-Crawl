// Audit the pixels in the delivered canvases independently of renderer constants.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { PNG } = require('pngjs')
function frame(id, version = 'ui-v2') {
  const { data, width, height } = PNG.sync.read(
    fs.readFileSync(path.join(__dirname, '..', version, 'out', 'Frames', id + '.png'))
  )
  assert.equal(width, 960)
  assert.equal(height, 540)
  return (x, y) => data.readUInt32BE((x + width * y) * 4) >>> 8
}
const report = { strips: [], comparisons: [] }
function strip(id, y, kind, lined = true) {
  const at = frame(id)
  const battle = kind === 'role'
  const border = at(696, y)
  const ref = id + ' y=' + y
  // Inspect both horizontal caps and each column of the vertical stroke.
  for (let r = y; r < y + 28; r++) {
    for (let x = 696; x < 944; x++) {
      if (x < 698 || x >= 942 || r < y + 2 || r >= y + 26)
        assert.equal(at(x, r), border, ref + ' interrupted border at ' + x + ',' + r)
    }
    if (lined) {
      for (const dx of [0, 1]) {
        assert.equal(at(694 + dx, r), at(944 + dx, r), ref + ' unequal trim')
        assert.notEqual(at(694 + dx, r), border, ref + ' covered trim')
      }
    }
  }
  function bounds(x0, x1, colors) {
    let left = x1,
      top = 1000,
      right = 0,
      bottom = 0
    for (let r = y; r < y + 28; r++)
      for (let x = x0; x < x1; x++) {
        if (!colors.includes(at(x, r))) continue
        left = Math.min(x, left)
        right = Math.max(x, right)
        top = Math.min(r, top)
        bottom = Math.max(r, bottom)
      }
    return [left, top - y, right, bottom - y]
  }
  const label = bounds(
    battle ? 722 : 698,
    battle ? 812 : 830,
    [0x88ede0, 0x8fecd7, 0xff9888, 0xffcc7a, 0xffad7a]
  )
  const value = bounds(battle ? 890 : 830, 942, battle ? [0x88ede0] : [0xffcc7a])
  assert.deepEqual(
    [label[0], label[1], value[1], value[2], value[3]],
    [battle ? 722 : 704, 6, 6, 935, 19],
    ref + ' ' + [label, value]
  )
  if (!battle) assert.ok(value[0] - label[2] - 1 >= 6, ref + ' label spacing')
  report.strips.push([id, y, kind])
}
function same(a, b, x0, y0, w, h, description) {
  for (let x = x0; x < x0 + w; x++)
    for (let y = y0; y < y0 + h; y++) assert.equal(a(x, y), b(x, y), description + ' at ' + x + ',' + y)
  report.comparisons.push(description)
}
for (const id of [
  'Party',
  'Seven',
  'Defeated',
  'Begin',
  'Town',
  'Travel-Party',
  'Flooded-Belfry-Party-View',
  'Sunken-Kiln-Party-View',
])
  strip(id, 128, 'status', false)
for (const id of [
  'Travel',
  'Flooded-Belfry-Explore',
  'Sunken-Kiln-Explore',
  'Flooded-Belfry-Five-Digit-Wealth',
  'Sunken-Kiln-Five-Digit-Wealth',
  'Flooded-Belfry-Wounded-and-At-Risk',
  'Sunken-Kiln-Wounded-and-At-Risk',
  'Flooded-Belfry-Wide-Balance',
  'Sunken-Kiln-Wide-Balance',
])
  strip(id, 128, 'status')
for (const id of [
  'Combat',
  'Crossing',
  'skillExample',
  ...Array.from({ length: 4 }, (_, i) => 'Combat-Palette-' + (i + 1)),
  ...Array.from({ length: 7 }, (_, i) => 'Field-Palette-' + (i + 1)),
]) {
  strip(id, 128, 'role')
  strip(id, 232, 'role')
}
for (const id of ['react', 'logExample']) strip(id, 240, 'role')
for (const id of ['Combat', 'Crossing']) {
  for (const y of [134, 238]) same(frame(id), frame(id, 'ui-v1'), 704, y, 14, 14, id + ' diamond ' + y)
}
// Check the actual headshot, allowing the adaptive backings to vary.
const source = PNG.sync.read(fs.readFileSync(path.join(__dirname, '../../source-grid-128/frames/01.png')))
for (const id of ['Party', 'Seven', 'Travel', 'Combat', 'Flooded-Belfry-Explore', 'Sunken-Kiln-Explore']) {
  const observed = frame(id)
  let count = 0
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const pixel = source.data.readUInt32BE(4 * ((15 + y) * 128 + 34 + x))
      if ((pixel & 255) !== 255) continue
      assert.equal(observed(702 + x, 58 + y), pixel >>> 8, id + ' headshot ' + x + ',' + y)
      count++
    }
  assert.ok(count > 1000)
  report.comparisons.push(id + ' fixed headshot')
}
for (const id of ['Rest', 'Fusion-Primary', 'Flaws'])
  same(frame('Sell'), frame(id), 698, 64, 72, 72, id + ' service frame')
const selected = frame('list')
for (let y = 336; y < 406; y++) {
  assert.equal(selected(696, y), selected(942, y), 'Selected row border ' + y)
  assert.equal(selected(942, y), 0xf4b756, 'Selected row interrupted at ' + y)
}
report.comparisons.push('Selected row trim')
fs.writeFileSync(path.join(__dirname, 'pixels.json'), JSON.stringify(report, null, 1) + '\n')
console.log(report.strips.length, 'status rows and', report.comparisons.length, 'pixel comparisons passed')
