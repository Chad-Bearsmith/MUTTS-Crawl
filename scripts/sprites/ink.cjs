// Sheet D outline calibration on newly imported frames. Never use for palette variants.
const { PNG } = require('pngjs'),
  fs = require('node:fs'),
  assert = require('node:assert/strict')
const read = (f) => PNG.sync.read(fs.readFileSync(f)),
  rgb = (p, i) => [0, 1, 2].map((c) => p.data[4 * i + c])
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
const median = (a) => a.sort((a, b) => a - b)[Math.floor(a.length / 2)]
function analyze(p) {
  const rim = [],
    inside = []
  for (let i = 0; i < p.data.length / 4; i++) {
    if (!p.data[4 * i + 3]) continue
    assert.equal(p.data[4 * i + 3], 255)
    ;([-1, 1, p.width, -p.width].some((k) => !p.data[4 * (i + k) + 3]) ? rim : inside).push(i)
  }
  return { rim, inside, ink: range(3, (c) => median(rim.map((i) => p.data[4 * i + c]))) }
}
function apply(p, target) {
  const { rim, inside, ink } = analyze(p)
  // Shift the dark ramp to the approved plum, with less change in lighter areas.
  for (const i of inside) {
    const q = rgb(p, i)
    const v = 0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2]
    const t = Math.max(0, Math.min(1, (85 - v) / 65))
    for (let c = 0; c < 3; c++)
      p.data[4 * i + c] = Math.min(255, Math.max(0, Math.round(q[c] + t * (target[c] - ink[c]))))
  }
  for (const i of rim)
    for (let c = 0; c < 3; c++) {
      p.data[i * 4 + c] =
        target[c] + Math.min(5, Math.max(-5, Math.round((p.data[4 * i + c] - ink[c]) * 0.45)))
    }
  return { ink, target, rim: rim.length }
}
function run(src, dir) {
  const target = analyze(read(__dirname + '/../../docs/visual/source-grid-128/characters.png')).ink
  fs.mkdirSync(dir)
  const sheet = new PNG({ width: 512, height: 256 })
  const report = range(8, (i) => {
    const p = read(src + '/' + (i + 1) + '.png')
    assert(p.width === 128 && p.height === 128)
    const meta = apply(p, target)
    fs.writeFileSync(dir + '/' + (i + 1) + '.png', PNG.sync.write(p))
    PNG.bitblt(p, sheet, 0, 0, 128, 128, (i % 4) * 128, (i >> 2) * 128)
    return meta
  })
  fs.writeFileSync(dir + '/atlas.png', PNG.sync.write(sheet))
  fs.writeFileSync(dir + '/ink.json', JSON.stringify(report, null, 2))
}
if (require.main === module) run(...process.argv.slice(2))
module.exports = { run }
