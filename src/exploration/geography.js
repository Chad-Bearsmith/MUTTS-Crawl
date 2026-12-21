// Adapted from the approved 07c v4 geography, channels, landmarks and verge.
// Pixel-space terrain and collision sample the same river and tributaries.
import places from '../../docs/visual/approved/locations-07b-v5/places.json' with { type: 'json' }
const { hypot, exp, cos, max, min, abs, round, floor, imul, sqrt, sin } = Math
const key = (x, y) => y * 80 + x
const X = (p) => p % 80,
  Y = (p) => floor(p / 80)
function rnd(x, y, n = 0) {
  let a = (imul(x + 12345, 374761393) + imul(y - 7245, 668265263) + imul(n + 1001, 83575387)) | 0
  a = imul(a ^ (a >>> 13), 1274126177)
  return ((a ^ (a >>> 16)) >>> 0) / 4294967296
}
const lerp = (a, b, k) => a + (b - a) * k
const ease = (t) => t * t * (3 - 2 * t)
function noise(x, y, n) {
  const i = floor(x),
    j = floor(y),
    u = ease(x - i),
    v = ease(y - j)
  return lerp(
    lerp(rnd(i, j, n), rnd(i + 1, j, n), u),
    lerp(rnd(i, j + 1, n), rnd(i + 1, j + 1, n), u),
    v
  )
}
function tint(a, b, k) {
  let o = 0
  for (const s of [0, 8, 16]) o |= round(lerp((a >> s) & 255, (b >> s) & 255, k)) << s
  return o
}
const ramp = (s) => s.split(' ').map((v) => parseInt(v, 16))
const grass = ramp('24303a 2f4142 384941 47533c 56613f 686d40 787c43 898844 9e9447 aca353 c5b557')
const dirt = ramp('402839 51353e 664441 785049 8e5e4a 9e6d51 ae7b57 bb895f c59466 d7a977')
const water = ramp('1d2a41 163650 14435e 14516b 1a6077 1e7283 258891 3fa1a1 69bbad 9ad5b9 caebd3')
const stone = ramp('211e31 382c3d 4b3742 60464a 755349 906c53 ab8762 dab578')
const timber = ramp('1d172a 362134 522e37 6b3f3a 8e5140 a66844 c1864d dea45d f2c87a')
const tuft = ramp('2b3034 384032 495038 627036 86833b a19a45 beab4f dcc465 f2de88')
const val = (a, x) => a[min(a.length - 1, max(0, round(x)))]
const cell = (x, y) => key(floor(x / 64), floor(y / 64))
function geography(input) {
  const m = { ...input }
  for (const k of ['land', 'water', 'roads', 'trees']) m[k] = new Set(m[k])
  if (m.atlas) {
    m.bridges = m.atlas.bridges
    m.links = new Map(
      [...m.roads].map((p) => [p, [-m.width, 1, m.width, -1].map((d) => m.roads.has(p + d))])
    )
    return m
  }
  m.bank = Array.from(
    { length: m.height },
    (_, y) =>
      min(
        ...Array.from(input.water)
          .filter((p) => Y(p) === y)
          .map(X)
      ) * 64
  )
  m.bridges = m.bank.map((x, y) => [x, y * 64 + 32]).filter(([x, y]) => m.roads.has(cell(x, y)))
  const links = (m.links = new Map())
  for (let p of m.roads)
    links.set(p, [m.roads.has(p - 80), m.roads.has(p + 1), m.roads.has(p + 80), m.roads.has(p - 1)])
  return m
}
function banks(m, y) {
  const ay = y / 64 - 0.5,
    j = floor(ay),
    s = m.seed + 61
  const left = lerp(m.bank[max(0, j)], m.bank[min(m.height - 1, j + 1)], ease(ay - j))
  const wiggle = (n) =>
    (noise(y / 40, n, s) - 0.5) * 14 + (noise(y / 10, n, s) - 0.5) * 7 + (noise(y / 3, n, s) - 0.5) * 5
  return [left + wiggle(0), left + 320 + wiggle(14)]
}
// The atlas uses a signed field at tile centers. Pixel-space perturbations
// stay small enough for a timber deck to cover both banks. Use this same
// function for the native walking grid, shore decorations and water shading.
export function shoreline(m, x, y) {
  const u = min(m.width - 1.001, max(0, x / 64 - 0.5))
  const v = min(m.height - 1.001, max(0, y / 64 - 0.5))
  const i = floor(u),
    j = floor(v),
    p = j * m.width + i,
    q = p + m.width
  const depths = m.atlas.depth
  const a = lerp(depths[p], depths[p + 1], u - i),
    b = lerp(depths[q], depths[q + 1], u - i)
  const d = lerp(a, b, v - j)
  if (abs(d) > 48) return d
  const rough =
    (noise(x / 33, y / 34, m.seed + 61) - 0.5) * 15 +
    (noise(x / 10, y / 9, m.seed + 122) - 0.5) * 7 +
    (noise(x / 4, y / 3, m.seed + 63) - 0.5) * 5
  return d + rough * min(1, (48 - abs(d)) / 26)
}
function placements(m, size) {
  if (m.woodland) {
    return m.woodland
  }
  const k = size / 128,
    s = m.seed
  const forest = []
  for (const p of m.trees) {
    const x = (m.atlas ? p % m.width : X(p)) * 64 + 32,
      y = (m.atlas ? floor(p / m.width) : Y(p)) * 64 + 54,
      a = rnd(x, y, s + 7)
    const type = a < 0.36 ? 0 : a < 0.68 ? 1 : a < 0.79 ? 2 : 3,
      flip = rnd(y, x, s) > 0.55
    const tx = x + floor(rnd(x, y, s) * 9) - 4,
      ty = y + floor(rnd(x, y, s + 2) * 8) - 4
    // The leaning tree's root is 16 px off-center on the 128 grid.
    const dx = type === 2 ? (flip ? -1 : 1) * 16 * (k - 1) : 0
    forest.push({ x: tx, y: ty, type, flip, p, ox: tx - size / 2 + dx, oy: ty - size + 2 })
  }
  return forest
}
const shapes = [
  [-166, -24],
  [161, -23],
  [-132, -22],
  [159, -22],
  [-126, -21],
  [154, -22],
  [-116, -29],
  [137, 66],
]
function markers(m) {
  return m.sites.flatMap((s, i) => {
    if (s.type === 'enemy') return []
    const n = s.art ?? (i < 8 ? i : s.kiln ? 3 : 2)
    const art = places[n],
      sx = (m.atlas ? s.pos % m.width : X(s.pos)) * 64 + 32,
      sy = (m.atlas ? floor(s.pos / m.width) : Y(s.pos)) * 64 + 32
    const [u, v] = shapes[n],
      x = sx + u
    // Northern bends can pass within three cells of the mill town and weir.
    // Keep 32 px of space above the silhouette on these maps.
    const closeBend = (n === 1 || n === 5) && m.roads.has(s.pos - 3 * (m.atlas ? m.width : 80) + 1)
    const y = sy + (closeBend ? Math.max(v, art.h + 34 - 3 * 64) : v)
    const ox = x - art.size / 2,
      oy = y - art.size + 4
    return { ...s, i, n, sx, sy, x, y, ox, oy, art, entryX: ox + art.entry[0], width: art.w }
  })
}
// Reserve the frontage, and keep nearby crowns away from the silhouette.
function clearance(m, t) {
  for (const a of m.markers) {
    const dx = Math.abs(t.x - a.x),
      dy = t.y - a.y
    const width = a.width
    if (dx < width / 2 + 56 && dy > -(a.art.h + 4) && dy < 112) return false
    if (dx < width / 2 + 30 && dy > -(a.art.h - 13) && dy < 46) return false
    if (dx < width / 2 + 60 && dy > -35 && dy < 132) return false
  }
  return true
}
function pathDistance(a, x, y) {
  const gx = a.entryX,
    gy = a.y - 8
  const dx = a.sx - gx,
    dy = a.sy - gy
  const t = Math.max(0, Math.min(1, ((x - gx) * dx + (y - gy) * dy) / (dx * dx + dy * dy)))
  const bend = dx === 0 ? 0 : Math.sin(t * Math.PI) * (a.n === 7 ? 14 : 9)
  return Math.hypot(x - gx - dx * t, y - gy - dy * t - bend)
}
const bump = (d, h) => exp(-((d / h) ** 2))
function profile(site, u, v, noise, s) {
  const x = u - site.x,
    y = v - site.y
  const wave =
    (noise(u / 41, v / 23, s + 6) - 0.5) * 14 +
    (noise(u / 10, v / 7, s + 14) - 0.5) * 8 +
    (noise(u / 4, v / 2, s + 31) - 0.5) * 4
  if (site.n === 0) {
    // Deep ferry channel and a shallow landing running under the pier.
    const west = -267 + 25 * sin((y - 12) / 57) - 10 * sin(y / 23)
    const east = -134 + 23 * sin((y + 35) / 58) + 76 * bump(y, 47) - 10 * sin(y / 20)
    return min(x - west, east - x) + wave
  }
  if (site.n === 1) {
    // The millrace branches from the river above the wheel and rejoins below.
    const main = 106 - abs(x - (247 + 29 * sin(y / 56) + 7 * cos(y / 18)))
    const lead = y < 0 ? 1.12 * max(0, -y - 43) : 1.23 * max(0, y - 8)
    const center = 7 + lead + 13 * sin(y / 26)
    const width = 31 + min(abs(y) * 0.22, 31)
    const race = (width - abs(x - center)) * 0.78
    return max(race, main) + wave
  }
  if (site.n === 5) {
    const bend = sin(y / 54) * 25 + sin(y / 19) * 5
    const center = bend + max(0, -y - 111) * 0.46 + max(0, y - 58) * 0.83
    const width = 39 + min(46, abs(y) * 0.32) + 8 * sin(y / 29)
    return width - abs(x - center) + wave * 0.84
  }
  // A flooded ruin on a wetland shelf approached from a stone causeway.
  const channel = 108 - abs(x + 104 + 26 * sin(y / 70) + 12 * sin(y / 19))
  const shore = 158 - hypot((x + 25) * 0.96, (y + 34) * 1.26) + 8 * sin(y / 18)
  const approach = site.sx - site.x,
    throat = 2 + 18 * sin(Math.min(1, max(0, x / approach)) * 1.58)
  const levee = hypot(min(x, 0), y - throat) - (19 + max(0, x - 50) * 0.54)
  const island = max(
    22 - hypot(x + 126, y + 57) * 0.8,
    35 - hypot((x + 96) * 0.62, y - 111),
    30 - hypot(x + 153, (y + 162) * 0.6),
    26 - hypot((x + 62) * 0.65, y - 204)
  )
  const outlet = 15 - hypot((x - 48) * 0.52, max(0, y + 6))
  return min(max(channel, shore), max(levee, outlet), -island) + wave * (x < 0 || x > 72 ? 1.35 : 0.43)
}
function extra(m, x, y, noise) {
  const { abs, min, max } = Math
  let d = -100
  for (const a of m.waterSites) {
    let u = x - a.x,
      v = y - a.y,
      dy = abs(v)
    if (a.n === 0) {
      if (u > 18 || dy > 505) continue
      u += Math.pow(max(0, dy - 110) / 11, 2)
    } else if (a.n === 1) {
      if (u < -70 || dy > 514) continue
      u -= Math.pow(max(0, dy - 104) / 13, 2)
    } else if (a.n === 2) {
      if (u < -340 || u > 211 || v > 318) continue
    } else {
      // End the weir channel inside the main river, even on sharp bends.
      if (u < -154 || dy > 320 || (!m.atlas && x > m.bank[y >> 6] + 144)) continue
      u -= Math.pow(max(0, dy - 85) / 9, 2)
    }
    if (m.atlas && (abs(x - a.x) > 520 || dy > 420)) continue
    let w = profile(a, a.x + u, y, noise, m.seed)
    if (a.n === 2) w = min(w, 258 - v + 20 * Math.sin(x / 38))
    if (a.n === 5) w /= 1 + max(0, dy - 106) / 48
    // Round off tributaries before they can cross an unrelated road.
    if (m.atlas && a.n === 2) w = min(w, a.sx - x - 34, 320 - dy + 10 * sin(x / 34))
    if (m.atlas)
      w = min(w, 368 - dy + 10 * sin(x / 34), (a.n === 5 ? 514 : 402) - abs(x - a.x) + 9 * cos(y / 27))
    d = max(d, w)
  }
  return d
}

export {
  geography,
  markers,
  placements,
  clearance,
  banks,
  extra,
  noise,
  profile,
  key,
  X,
  Y,
  cell,
  lerp,
  ease,
  tint,
  rnd,
  grass,
  dirt,
  water,
  stone,
  timber,
  tuft,
  val,
  pathDistance,
}
