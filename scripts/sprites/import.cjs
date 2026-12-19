// Convert a transparent 4 by 2 character sheet into review-only native pixels.
const { PNG } = require('pngjs'),
  fs = require('node:fs'),
  assert = require('node:assert/strict')
const N = 128,
  ground = 126,
  make = (w = N, h = N) => new PNG({ width: w, height: h })
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)),
  sq = (x) => x * x
function shape(p, cell) {
  const { width: w, height: h, data } = p,
    col = cell % 4,
    row = cell >> 2
  const x0 = Math.round((col * w) / 4),
    x1 = Math.round(((col + 1) * w) / 4),
    y0 = Math.round((row * h) / 2),
    y1 = Math.round(((row + 1) * h) / 2)
  const ids = [],
    box = [w, h, 0, 0]
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      if (data[4 * (y * w + x) + 3] < 145) continue
      ids.push(y * w + x)
      box[0] = Math.min(box[0], x)
      box[1] = Math.min(box[1], y)
      box[2] = Math.max(box[2], x)
      box[3] = Math.max(box[3], y)
    }
  const [left, top, right, base] = box,
    H = base - top + 1
  assert(
    left > x0 && top > y0 && right < x1 - 1 && base < y1 - 1 && ids.length > 500,
    'Check clipping and transparency in cell ' + (cell + 1)
  )
  const feet = ids.filter((i) => Math.floor(i / w) > base - 0.035 * H).map((i) => i % w)
  const foot = (Math.min(...feet) + Math.max(...feet) + 1) * 0.5
  return { box, H, foot }
}
function convert(p, shape, target) {
  const { width: w, height: h, data: s } = p,
    {
      box: [l, t, r, b],
      H,
      foot,
    } = shape,
    k = H / target
  assert(k >= 2, 'Reconstruction requires at least two source pixels per native step')
  // Match the nearest coherent steps of the drawn grid. Keep the physical
  // anchor, the figure's total height and one shared horizontal/vertical scale.
  const bx = (x) => foot + (x - 64) * k,
    by = (y) => b + 1 + (y - ground) * k
  const edges = [new Float64Array(w), new Float64Array(h)]
  for (let y = t; y <= b; y++)
    for (let x = l; x <= r; x++) {
      const u = 4 * (y * w + x)
      for (let axis = 0; axis < 2; axis++) {
        const v = u - 4 * (axis ? w : 1)
        if (s[u + 3] < 160 || s[v + 3] < 160) continue
        const g =
          0.29 * Math.abs(s[u] - s[v]) +
          0.51 * Math.abs(s[u + 1] - s[v + 1]) +
          0.2 * Math.abs(s[u + 2] - s[v + 2])
        edges[axis][axis ? y : x] += Math.max(0, g - 17) * (y < t + H * 0.29 ? 3 : 1)
      }
    }
  function fit(f, a) {
    let candidates = [{ val: 0, d: 0, seq: [] }]
    for (let i = 0; i <= 128; i++) {
      const next = [],
        ideal = f(i),
        limit = (a === 0 ? i === 64 : i === ground || i === ground - target)
          ? 0.501
          : Math.min(1.88, k * 0.46)
      for (let x = Math.ceil(ideal - limit); x <= ideal + limit; x++) {
        const d = x - ideal,
          edge = edges[a]
        const benefit = Math.log1p(
          ((edge[x] || 0) + 0.21 * ((edge[x + 1] || 0) + (edge[x - 1] || 0))) / 540
        )
        let high = -Infinity,
          current
        for (let q of candidates) {
          if (Math.abs(q.d - d) > 1.23 || x <= q.seq.at(-1)) continue
          const val = q.val + benefit - 0.15 * sq(q.d - d) - 0.096 * sq(d)
          if (val > high) {
            high = val
            current = { val, d, seq: q.seq.concat(x) }
          }
        }
        if (current) next.push(current)
      }
      candidates = next
    }
    return candidates.sort((a, b) => b.val - a.val)[0].seq
  }
  const xs = fit(bx, 0),
    ys = fit(by, 1)
  const X = (x) => xs[x],
    Y = (y) => ys[y]
  assert(X(1) < l && X(127) > r, 'Centered figure exceeds safe width')
  const out = make(),
    map = new Int32Array(N * N).fill(-1),
    border = map.slice()
  for (let j = ground - target; j < ground; j++)
    for (let i = 1; i < N - 1; i++) {
      let u = N * j + i,
        a = Math.round(X(i)),
        c = Math.round(X(i + 1)),
        d = Math.round(Y(j)),
        e = Math.round(Y(j + 1))
      if (c <= l || a > r) continue
      let pts = [],
        wt = 0,
        total = 0,
        m = [0, 0, 0]
      for (let y = d; y < e; y++)
        for (let x = a; x < c; x++) {
          const z = w * y + x,
            v = s[z * 4 + 3]
          if (v < 120) continue
          const f =
            ((1 - 0.23 * (sq((2 * x + 1 - a - c) / (c - a)) + sq((2 * y + 1 - d - e) / (e - d)))) * v) /
            255
          total += v / 255
          wt += f
          for (let n = 0; n < 3; n++) m[n] += s[4 * z + n] * f
          pts.push({ z, f })
        }
      if (total < 0.47 * (e - d) * (c - a) || !pts.length) continue
      m = m.map((x) => x / wt)
      let high = -Infinity,
        dark = -Infinity,
        darkest = -Infinity,
        stroke
      // Prefer the middle of a sustained narrow line to skin or cloth on either side.
      const green = (z) => s[z * 4 + 1],
        step = Math.round(k * 0.81),
        span = Math.max(1, Math.round(k * 0.44))
      function line(z, normal, along) {
        const a = step * normal,
          v = span * along
        let strength = 0
        for (const o of [z, z - v, z + v]) {
          if (s[o * 4 + 3] < 165 || s[(o + a) * 4 + 3] < 165 || s[(o - a) * 4 + 3] < 165) return 0
          strength += Math.min(green(o + a), green(o - a)) - green(o)
        }
        return strength / 3
      }
      for (const { z, f } of pts) {
        const [R, G, B] = [s[z * 4], s[z * 4 + 1], s[z * 4 + 2]]
        let g = 0
        for (const q of pts)
          g += q.f / (1 + (sq(R - s[q.z * 4]) + sq(G - s[q.z * 4 + 1]) + sq(B - s[q.z * 4 + 2])) / 1500)
        const score =
          (9200 * g) / wt +
          320 * f -
          (0.22 * (sq(R - m[0]) + 1.25 * sq(G - m[1]) + 0.85 * sq(B - m[2]))) / f
        if (score > high) {
          high = score
          map[u] = z
        }
        let contour = -(sq(R - 28) + sq(G - 12) + sq(B - 38)) + f * 18
        if (G < 41 && contour > dark) {
          dark = contour
          border[u] = z
        }
        if (G < 132 && m[1] - G > 10) {
          const lineWeight = Math.max(line(z, w, 1), line(z, 1, w)) * (0.35 + 0.65 * f)
          if (lineWeight > darkest) {
            darkest = lineWeight
            stroke = z
          }
        }
      }
      if (darkest > 42 && green(map[u]) > green(stroke) + 20) map[u] = stroke
      // A sliver of sclera or an earring can be smaller than the apparent grid.
      // Favor near-white glints just beside a dark upright feature in the upper third.
      if (j < ground - target * 0.68 && green(map[u]) > 55) {
        let best = 0
        for (const { z, f } of pts) {
          const v = green(z),
            v2 = green(z + step)
          if (v < 205 || s[4 * z + 2] < 168 || v2 > 77 || s[4 * (z + step) + 3] < 210) continue
          const score = (v - 150) * f
          if (score > best && score > 33) {
            map[u] = z
            best = score
          }
        }
      }
      // Preserve clefts and catches by avoiding intermediate tones where a cell
      // includes a hard light/dark boundary. Do not create new colors.
      const v = map[u],
        gg = green(v)
      const min = Math.min(...pts.map((q) => green(q.z))),
        max = Math.max(...pts.map((q) => green(q.z)))
      if (max - min > 52 && gg > min + 4 && gg < max - 4) {
        const sign = gg - m[1] > 0 ? 1 : -1
        const target = gg + 0.55 * ((sign === 1 ? max : min) - gg)
        let best = Infinity
        for (const q of pts) {
          const d = Math.abs(green(q.z) - target) + 27 * (1 - q.f)
          if (d < best) {
            best = d
            map[u] = q.z
          }
        }
      }
    }
  // Keep a continuous dark boundary around transparent regions.
  {
    const around = [1, -1, N, -N]
    for (let v = 0; v < 2; v++) {
      const prev = map.slice()
      for (let i = 0; i < N * N; i++) {
        if (map[i] < 0 || !around.some((d) => prev[i + d] < 0)) continue
        if (border[i] >= 0) map[i] = border[i]
        else if (s[map[i] * 4 + 1] > 65) map[i] = -1
      }
    }
  }
  // Pick a local exemplar from nearby similar tones, keeping authored seams separate.
  {
    const prev = map.slice(),
      dist = (a, b) =>
        sq(s[4 * a] - s[4 * b]) + sq(s[4 * a + 1] - s[4 * b + 1]) + sq(s[4 * a + 2] - s[4 * b + 2])
    for (let u = 0; u < map.length; u++) {
      const z = prev[u]
      if (z < 0 || [1, -1, N, -N].some((d) => prev[u + d] < 0)) continue
      const near = [1, -1, N, -N, 129, -129, 127, -127]
        .map((d) => prev[u + d])
        .filter((q) => q >= 0 && dist(z, q) < 25 ** 2 * 3)
      if (near.length < 3) continue
      const loss = (a) => dist(a, z) * 4.4 + near.reduce((b, q) => b + Math.min(1350, dist(a, q)), 0)
      const i = u % 128,
        j = u >> 7
      let low = loss(z)
      for (let y = Math.round(Y(j)); y < Math.round(Y(j + 1)); y++)
        for (let x = Math.round(X(i)); x < Math.round(X(i + 1)); x++) {
          const v = w * y + x
          if (s[4 * v + 3] < 190 || dist(v, z) > 18 ** 2 * 3) continue
          const cost = loss(v)
          if (cost < low) {
            low = cost
            map[u] = v
          }
        }
    }
  }
  for (let i = 0; i < map.length; i++)
    if (map[i] >= 0) {
      s.copy(out.data, 4 * i, 4 * map[i], 4 * map[i] + 3)
      out.data[4 * i + 3] = 255
    }
  return {
    out,
    meta: { ...shape, target, k, xs, ys, proof: Array.from(map.entries()).filter((a) => a[1] >= 0) },
  }
}
function run(src, dir) {
  const sheet = PNG.sync.read(fs.readFileSync(src)),
    atlas = make(512, 256)
  const shapes = range(8, (i) => shape(sheet, i)),
    typical = shapes
      .map((s) => s.H)
      .sort((a, b) => a - b)
      .slice(3, 5)
      .reduce((a, b) => (a + b) / 2)
  fs.mkdirSync(dir)
  const save = (im, name) => fs.writeFileSync(dir + '/' + name + '.png', PNG.sync.write(im))
  const metadata = shapes.map((shape, i) => {
    const target = Math.max(100, Math.min(105, Math.round((102 * shape.H) / typical)))
    const { out, meta } = convert(sheet, shape, target)
    save(out, i + 1)
    PNG.bitblt(out, atlas, 0, 0, N, N, (i % 4) * N, (i >> 2) * N)
    return meta
  })
  save(atlas, 'atlas')
  fs.writeFileSync(dir + '/map.json', JSON.stringify(metadata))
}
if (require.main === module) run(...process.argv.slice(2))
module.exports = { run }
