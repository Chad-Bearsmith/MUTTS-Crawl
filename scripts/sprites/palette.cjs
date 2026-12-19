// Offline 06b pilot. Choose pixels only by their explicit material map.
// No search by source color, resampling, blending between frames, or runtime dependency.
const { PNG } = require('pngjs')
const { createHash } = require('node:crypto')
const assert = require('node:assert/strict')
const hash = (b) => createHash('sha256').update(b).digest('hex')
function decode(c) {
  c /= 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
function encode(c) {
  return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055))
}
function lab([r, g, b]) {
  r = decode(r)
  g = decode(g)
  b = decode(b)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}
function linear(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}
// Reduce chroma before quantization if the destination falls outside sRGB.
function gamut(L, a, b) {
  let rgb = linear(L, a, b)
  const valid = (v) => v >= 0 && v <= 1
  if (!rgb.every(valid)) {
    let lo = 0,
      hi = 1
    for (let i = 0; i < 14; i++) {
      const t = (lo + hi) / 2
      if (linear(L, a * t, b * t).every(valid)) lo = t
      else hi = t
    }
    rgb = linear(L, lo * a, lo * b)
  }
  return rgb.map(encode)
}
function makeRamp(colors) {
  assert(colors.length >= 2)
  const swatches = colors.map((c) => {
    assert(/^[\da-f]{6}$/i.test(c))
    return lab(Buffer.from(c, 'hex'))
  })
  const stops = [[0, 0, 0], ...swatches, [1, 0, 0]]
  for (let i = 1; i < stops.length; i++)
    assert(stops[i][0] > stops[i - 1][0], 'ramp must go from dark to light')
  return (rgb) => {
    const [l, a, b] = lab(rgb),
      hi = stops.findIndex((s, i) => i && s[0] >= l)
    if (hi < 0) return rgb
    const low = stops[hi - 1],
      high = stops[hi],
      t = (l - low[0]) / (high[0] - low[0])
    const mix = (k) => low[k] * (1 - t) + high[k] * t
    // Keep a small share of the local color variation. Preserve lightness across the whole frame.
    return gamut(l, mix(1) * 0.91 + a * 0.09, mix(2) * 0.91 + b * 0.09)
  }
}
function apply(base, mask, materials) {
  assert(base.width === 128 && base.height === 128 && mask.width === 128 && mask.height === 128)
  const out = new PNG({ width: 128, height: 128 })
  base.data.copy(out.data)
  const ramps = new Map(
    Object.entries(materials).map(([code, colors]) => {
      assert(/^[\da-f]{6}$/i.test(code) && code !== '000000')
      return [parseInt(code, 16), makeRamp(colors)]
    })
  )
  const used = new Set()
  for (let p = 0; p < base.data.length; p += 4) {
    assert.equal(mask.data[p + 3], 255)
    const slot = mask.data.readUIntBE(p, 3)
    assert(base.data[p + 3] === 0 || base.data[p + 3] === 255, 'source alpha must be binary')
    if (!slot) continue
    const ramp = ramps.get(slot)
    assert(ramp, 'unknown material')
    assert.equal(base.data[p + 3], 255, 'material outside silhouette')
    const x = (p / 4) % 128,
      y = Math.floor(p / 512)
    assert(
      x > 0 &&
        x < 127 &&
        y > 0 &&
        y < 127 &&
        [4, -4, 512, -512].every((offset) => base.data[p + 3 + offset] === 255),
      'material touches silhouette edge'
    )
    const source = base.data.subarray(p, p + 3)
    const next = ramp(source)
    assert(Math.abs(lab(source)[0] - lab(next)[0]) < 0.003, 'lightness drift')
    out.data.set(next, p)
    used.add(slot)
  }
  assert.equal(used.size, ramps.size, 'unused ramp')
  return out
}
function compile(source, sourceHash, map, mapHash, materials, origin) {
  assert.equal(hash(source), sourceHash, 'source changed')
  assert.equal(hash(map), mapHash, 'mask changed')
  const frame = apply(PNG.sync.read(source), PNG.sync.read(map), materials)
  const portrait = new PNG({ width: 64, height: 64 })
  const [x, y] = origin
  assert([x, y].every((v) => Number.isInteger(v) && v >= 0 && v <= 64))
  PNG.bitblt(frame, portrait, x, y, 64, 64, 0, 0)
  return { frame, portrait }
}
// Review disconnected color matches. Keep near-neutral samples in a separate
// pool so saturated materials cannot vote on gray highlights or shading.
function nearby(base, map) {
  // Compare interior swatches even across gaps such as a bell splitting a scarf.
  const colors = []
  const gray = []
  const findings = []
  for (let i = 0; i < 128 * 128; i++) {
    const p = i * 4
    if (
      i % 128 === 0 ||
      i % 128 === 127 ||
      !base.data[p + 3] ||
      ![-4, 4, -512, 512].every((d) => base.data[p + 3 + d])
    )
      continue
    const [l, a, b] = lab(base.data.subarray(p, p + 3))
    const point = { x: i % 128, y: i >> 7, l, a, b, id: map.data.readUIntBE(p, 3) }
    const chroma = Math.hypot(a, b)
    if (l >= 0.28 && chroma <= 0.03) gray.push(point)
    if (l >= 0.255 && chroma >= 0.038) colors.push(point)
  }
  function differs(p, pool, radius, minimum, similar) {
    const counts = new Map()
    let total = 0
    for (const q of pool) {
      if (q === p || Math.abs(p.x - q.x) > radius || Math.abs(p.y - q.y) > radius) continue
      if (!similar(p, q)) continue
      counts.set(q.id, (counts.get(q.id) || 0) + 1)
      total++
    }
    for (const [id, count] of counts)
      if (p.id !== id && count >= minimum && count / total >= 2 / 3) return true
    return false
  }
  const closeColor = (p, q) =>
    ((p.l - q.l) * 0.5) ** 2 + (p.a - q.a) ** 2 + (p.b - q.b) ** 2 < 0.023 ** 2
  for (const p of colors) if (differs(p, colors, 12, 3, closeColor)) findings.push(p)
  // A single gray pixel can be a tiny stud or an exposed feather. Never auto-fill.
  const closeLight = (p, q) => Math.abs(q.l - p.l) < 0.09
  const neutrals = gray
    .filter((p) => differs(p, gray, 16, 4, closeLight))
    .map((p) => 'gray ' + p.x + ',' + p.y)
  return findings
    .filter((p) =>
      findings.some(
        (q) => q.id === p.id && q !== p && Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y)) === 1
      )
    )
    .map((p) => 'swatch ' + p.x + ',' + p.y)
    .concat(neutrals)
}

// An entire detached fold can be mistinted even if none of its edges stand
// out. Require explicit review of each small piece and its exact footprint.
// Single pixels are already covered by the speck check.
function smallPatches(map) {
  assert(map.width === 128 && map.height === 128)
  const seen = new Uint8Array(128 * 128)
  const patches = []
  for (let first = 0; first < seen.length; first++) {
    if (seen[first]) continue
    const code = map.data.readUIntBE(4 * first, 3)
    if (!code) continue
    const queue = [first]
    seen[first] = 1
    for (const p of queue) {
      for (const step of [-129, -128, -127, -1, 1, 127, 128, 129]) {
        const q = p + step
        if (q < 0 || q >= seen.length || seen[q] || Math.abs((q % 128) - (p % 128)) > 1) continue
        if (map.data.readUIntBE(q * 4, 3) !== code) continue
        queue.push(q)
        seen[q] = 1
      }
    }
    if (queue.length > 1 && queue.length <= 16) {
      const pixels = queue.sort((a, b) => a - b).map((p) => [p % 128, p >> 7])
      patches.push({ code: code.toString(16).padStart(6, '0'), pixels })
    }
  }
  return patches
}

// A named area can have several pieces on one scanline and blank rows.
// Rows start at the named y. Spans use inclusive x coordinates in the native frame.
// Never derive expectations from the mask being checked.
function regionPixels(regions) {
  assert(
    regions && typeof regions === 'object' && Object.keys(regions).length,
    'missing feature regions'
  )
  const result = [],
    used = new Set()
  for (const [feature, [code, y0, rows]] of Object.entries(regions)) {
    assert(
      feature.trim() && /^[0-9a-f]{6}$/.test(code) && Number.isInteger(y0) && y0 >= 0,
      'invalid region ' + feature
    )
    const lines = rows.split(' ')
    assert(lines.length + y0 <= 128 && lines.some((row) => row !== '.'), 'invalid rows for ' + feature)
    for (const [dy, line] of lines.entries()) {
      if (line === '.') continue
      for (const span of line.split(',')) {
        assert(/^\d+(-\d+)?$/.test(span), 'invalid span for ' + feature)
        const [left, right = left] = span.split('-').map(Number)
        assert(left <= right && right < 128, 'invalid range for ' + feature)
        for (let x = left; x <= right; x++) {
          const y = y0 + dy,
            p = 128 * y + x
          assert(!used.has(p), 'overlapping features at ' + x + ',' + y)
          used.add(p)
          result.push({ x, y, code, feature })
        }
      }
    }
  }
  return result
}
function checkRegions(base, map, regions) {
  const points = regionPixels(regions)
  const codes = new Set()
  for (const { x, y, code, feature } of points) {
    const p = (128 * y + x) * 4
    assert.equal(base.data[p + 3], 255, feature + ' outside drawing at ' + x + ',' + y)
    assert.equal(map.data.toString('hex', p, p + 3), code, feature + ' at ' + x + ',' + y)
    codes.add(parseInt(code, 16))
  }
  assert(codes.has(0), 'missing protected region')
  for (let p = 0; p < map.data.length; p += 4)
    assert(codes.has(map.data.readUIntBE(p, 3)), 'missing material region')
  return points.length
}

// Flag abrupt new color breaks across a material boundary, even on diagonals.
// These are review prompts. Never infer the intended material from a color distance.
function inspectMaterials(base, map, frames) {
  assert(frames.length > 0)
  for (const img of [base, map, ...frames]) assert(img.width === 128 && img.height === 128)
  const ids = Array.from({ length: 16384 }, (_, p) => map.data.readUIntBE(p * 4, 3))
  const opaque = (p) => base.data[p * 4 + 3] === 255
  const coord = (p) => [p % 128, Math.floor(p / 128)].join(',')
  const notes = nearby(base, map)
  for (const { code, pixels } of smallPatches(map)) notes.push('patch ' + code + ' ' + pixels.join(' '))
  function distance(image, p, q) {
    const color = (i) => lab(image.data.subarray(i * 4, i * 4 + 3))
    const [l, a, b] = color(p),
      [u, v, w] = color(q)
    return Math.hypot(l - u, a - v, b - w)
  }
  for (let p = 0; p < ids.length; p++) {
    const slot = ids[p]
    for (const f of frames) {
      assert.equal(f.data[p * 4 + 3], base.data[p * 4 + 3], 'alpha drift at ' + coord(p))
      const changed = base.data.readUInt32BE(p * 4) !== f.data.readUInt32BE(p * 4)
      if (!slot) assert(!changed, 'spill at ' + coord(p))
      else if (!changed) notes.push('unchanged ' + coord(p))
    }
    if (!opaque(p)) continue
    const neighbors = [-129, -128, -127, -1, 1, 127, 128, 129]
      .map((d) => p + d)
      .filter((q) => Math.abs((p % 128) - (q % 128)) <= 1 && opaque(q))
    if (slot && neighbors.every((q) => ids[q] !== slot)) notes.push('speck ' + coord(p))
    if (!slot && neighbors.length === 8 && neighbors.every((q) => ids[q])) notes.push('hole ' + coord(p))
    for (const q of neighbors) {
      if (q <= p || ids[q] === slot) continue
      const original = distance(base, p, q)
      if (original < 0.036 && frames.some((f) => distance(f, p, q) - original > 0.033)) {
        notes.push('seam ' + coord(p) + ' ' + coord(q))
      }
    }
  }
  return [...new Set(notes)].sort()
}

// Check named landmarks independently of the map checksum, then require exact
// review of any intentional transitions, glints or tiny isolated components.
function reviewMaterials(base, map, frames, { landmarks, reviewed, regions }) {
  checkRegions(base, map, regions)
  const covered = new Set()
  for (const [label, points] of Object.entries(landmarks)) {
    assert(label.trim() && points.length)
    for (const [x, y, expected] of points) {
      assert([x, y].every((v) => Number.isInteger(v) && v >= 0 && v < 128))
      const p = (128 * y + x) * 4
      assert.equal(base.data[p + 3], 255, label + ' outside sprite')
      assert.equal(map.data.toString('hex', p, p + 3), expected, label + ' at ' + x + ',' + y)
      covered.add(parseInt(expected, 16))
    }
  }
  assert(covered.has(0), 'missing protected landmarks')
  for (let p = 0; p < map.data.length; p += 4)
    assert(covered.has(map.data.readUIntBE(p, 3)), 'missing material landmarks')
  const findings = inspectMaterials(base, map, frames)
  const expected = []
  for (const [reason, notes] of Object.entries(reviewed)) {
    assert(reason.trim() && Array.isArray(notes) && notes.length)
    expected.push(...notes)
  }
  assert.deepEqual(findings, expected.sort(), 'unreviewed or stale material findings')
  return findings
}

// Display source colors in isolation. Dim the rest of the silhouette uniformly.
function isolate(base, map, code) {
  assert(/^[a-f0-9]{6}$/.test(code))
  const out = new PNG({ width: 128, height: 128 })
  base.data.copy(out.data)
  const wanted = parseInt(code, 16)
  for (let i = 0; i < base.data.length; i += 4) {
    if (base.data[i + 3] && map.data.readUIntBE(i, 3) !== wanted) out.data.writeUInt32BE(0x231d2aff, i)
  }
  return out
}
// Keep the original visible. Highlight only the pixels under review in a copy.
// Read left to right as source, marked source, then each unmarked option.
function focusStrip(base, frames, pixels) {
  const strip = new PNG({ width: 128 * (frames.length + 2), height: 128 })
  for (const [i, image] of [base, base, ...frames].entries()) {
    assert(image.width === 128 && image.height === 128)
    PNG.bitblt(image, strip, 0, 0, 128, 128, 128 * i, 0)
  }
  for (const [x, y] of pixels) {
    assert([x, y].every((v) => Number.isInteger(v) && v >= 0 && v < 128))
    assert.equal(base.data[4 * (128 * y + x) + 3], 255)
    strip.data.writeUInt32BE(0x00ffcdff, 4 * (strip.width * y + 128 + x))
  }
  return strip
}
function compileOptions(bytes, map, b) {
  const exports = b.options.map((o) =>
    compile(bytes, b.source, map, b.mask, o.materials, b.portraitOrigin)
  )
  const findings = reviewMaterials(
    PNG.sync.read(bytes),
    PNG.sync.read(map),
    exports.map((e) => e.frame),
    b
  )
  return { exports, findings }
}
module.exports = {
  nearby,
  smallPatches,
  focusStrip,
  regionPixels,
  checkRegions,
  compile,
  compileOptions,
  isolate,
  inspectMaterials,
  reviewMaterials,
  hash,
  lab,
}

// Standalone use from an isolated review package. Accept only local asset identifiers.
if (require.main === module) {
  const fs = require('node:fs'),
    path = require('node:path')
  const [dir, out, mode] = process.argv.slice(2)
  assert(
    dir && out && (!mode || mode === '--inspect'),
    'Usage: node palette.cjs source-directory new-output-directory [--inspect]'
  )
  const load = (f) => fs.readFileSync(path.join(dir, f))
  const settings = JSON.parse(load('palettes.json'))
  const safe = (s) =>
    assert(typeof s === 'string' && /^[a-z0-9_-]+$/i.test(s), 'invalid asset identifier')
  const pending = new Map()
  for (const b of settings) {
    safe(b.key)
    const bytes = load('inputs/' + b.key + '-file.png')
    const head = load('inputs/' + b.key + '-headshot.png')
    const map = load('masks/' + b.key + '.png')
    assert.equal(hash(head), b.portrait, 'base portrait changed')
    const check = new PNG({ width: 64, height: 64 })
    PNG.bitblt(PNG.sync.read(bytes), check, ...b.portraitOrigin, 64, 64, 0, 0)
    assert(PNG.sync.read(head).data.equals(check.data), 'base crop mismatch')

    if (mode === '--inspect') {
      // Before review, emit diagnostics only. Never write candidate exports.
      const base = PNG.sync.read(bytes),
        labels = PNG.sync.read(map)
      const frames = b.options.map(
        (o) => compile(bytes, b.source, map, b.mask, o.materials, b.portraitOrigin).frame
      )
      const notes = inspectMaterials(base, labels, frames)
      const gray = notes
        .filter((note) => note.startsWith('gray '))
        .map((note) => note.slice(5).split(',').map(Number))
      const patches = smallPatches(labels).flatMap((p) => p.pixels)
      for (const [kind, points] of [
        ['gray', gray],
        ['patches', patches],
      ]) {
        if (points.length)
          pending.set(
            path.join(out, b.key + '-' + kind + '.png'),
            PNG.sync.write(focusStrip(base, frames, points))
          )
      }
      const codes = new Set(['000000', ...b.options.flatMap((o) => Object.keys(o.materials))])
      for (const code of codes) {
        pending.set(
          path.join(out, b.key + '-' + code + '.png'),
          PNG.sync.write(isolate(base, labels, code))
        )
      }
      pending.set(
        path.join(out, b.key + '.json'),
        JSON.stringify({ materials: b.materials, notes }, null, 2) + '\n'
      )
      continue
    }
    const batch = compileOptions(bytes, map, b)
    for (const [i, o] of b.options.entries()) {
      safe(o.id)
      safe(o.name)
      const { frame, portrait } = batch.exports[i]
      const f = [o.id, b.key, o.name].join('-') + '.png'
      for (const [directory, data] of [
        ['frames', frame],
        ['portraits', portrait],
      ]) {
        const target = path.join(out, directory, f)
        assert(!pending.has(target), 'duplicate export')
        pending.set(target, PNG.sync.write(data))
      }
    }
  }
  // Only create the directory after every drawing passes review.
  fs.mkdirSync(out)
  if (!mode) for (const d of ['frames', 'portraits']) fs.mkdirSync(path.join(out, d))
  for (const [target, png] of pending) fs.writeFileSync(target, png, { flag: 'wx' })
}
