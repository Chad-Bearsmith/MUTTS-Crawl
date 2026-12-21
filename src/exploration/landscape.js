// Native Windmill Hills landscape. Render one world-aligned chunk at a time.
import {
  banks,
  shoreline,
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
} from './geography.js'
const { max, min, abs, round, floor, imul, sqrt, sin } = Math
function paint(
  a,
  { s, span, rect, plot, line, mix, stonelet, grassFan, noise, rnd, water, tuft, stone, val }
) {
  const waterDepth = (x, y) => profile(a, x, y, noise, s)
  function rush(x, y, i) {
    span(x - 10, y + 1, 18, water[1])
    span(x + 3, y + 2, 10, water[7])
    grassFan(x - 3, y + 1, 12, 4)
    for (let j = 0; j < 5; j++) {
      const h = floor(6 + rnd(i, j, s) * 15),
        dx = j * 3 - 6,
        b = x + dx,
        u = b + round(dx * 0.5)
      line(b, y, u, y - h, 0x25202e)
      line(b + 1, y, u + 1, y - h + 1, tuft[5])
      if (h > 13) {
        rect(u - 1, y - h - 4, 3, 7, 0x281729)
        rect(u, y - h - 3, 2, 4, 0x9f5433)
        plot(u, y - h - 3, 0xffc473)
      }
    }
    grassFan(x + 2, y, 10, 6)
    span(x - 6, y + 1, 12, 0x2b4942)
    span(x - 3, y + 1, 6, 0x596441)
  }
  function lilies(x, y, i) {
    for (let n = 0; n < 5; n++) {
      const u = x + round(rnd(i, n, s + 37) * 35 - 16),
        v = y + round(rnd(i, n, s + 6) * 17 - 8)
      if (waterDepth(u, v) < 6) continue
      const w = 3 + round(rnd(n, i, s) * 4)
      span(u - w, v + 2, w * 2 + 1, 0x10253a)
      span(u - w + 1, v + 3, w * 2 - 2, water[3])
      span(u - w, v + 1, w * 2 + 1, 0x233933)
      span(u - w, v, w * 2, 0x5c7536)
      span(u - w + 1, v - 1, w * 2 - 2, 0x849537)
      span(u - w + 2, v - 2, w - 1, 0xcac257)
      span(u, v, 2, water[3])
      if (n === 0) {
        span(u - 4, v - 3, 8, 0x763750)
        span(u - 2, v - 2, 5, 0xb75564)
        span(u - 3, v - 4, 6, 0xfda7a1)
        span(u - 1, v - 5, 2, 0xffedbf)
        plot(u + 1, v - 3, 0xffd265)
      }
    }
  }
  for (let j = -13; j < 13; j++)
    for (let i = -15; i <= 15; i++) {
      const x = a.x + 25 * i + round(rnd(i, j, s) * 23),
        y = a.y + 22 * j + round(rnd(i, j, s + 55) * 20)
      const d = waterDepth(x, y),
        t = rnd(j, i, s + 34)
      if (d > 0 && d < 8 && y > a.y - 202 && t > (a.n === 2 ? 0.23 : 0.48)) {
        if (t > 0.68) rush(x, y, x)
        else {
          stonelet(x, y, 7 + round(rnd(i, j, s + 5) * 5))
          span(x - 9, y + 1, 6, water[7])
          span(x + 3, y + 1, 7, water[6])
        }
      }
      if (a.n === 2 && d > 9 && d < 32 && t > 0.82 && Math.hypot(x - a.x, y - a.y) > 79)
        lilies(x, y, x + y)
    }
  if (a.n === 2) {
    // Flagstones follow the turn of the causeway. Leave its broken edges exposed.
    for (let row = 0; row < 6; row++) {
      let left = row < 3 ? -20 : row === 3 ? -10 : row === 4 ? -2 : 18
      let right = [22, 21, 31, 94, 84, 61][row]
      const py = a.y + row * 6 - 5
      while (left < right) {
        const q = rnd(left, row, s),
          w = min(8 + round(q * 9), right - left)
        const u = a.x + left,
          v = py + round(q * 0.9)
        left += w + 1
        if (row === 3 && left > 35 && left < 73) span(u - 1, v - 1, w + 1, 0x48323b)
        if (w < 4 || (q < 0.13 && left > 25) || (left > 59 && q < 0.38)) continue
        const c = q > 0.71 ? 0xb38162 : q > 0.39 ? 0x996d58 : 0x865750
        span(u + 1, v + 4, w - 2, 0x43303a)
        span(u, v + 3, w, 0x614049)
        span(u, v + 1, w, c)
        span(u + 1, v + 2, w - 2, c)
        span(u + 1, v, w - 3, q > 0.62 ? 0xd89f6c : 0xb68267)
        if (w > 11) span(u + 3, v + 2, 3, 0x9f7363)
        if (q > 0.85 && row > 3) grassFan(u + 2, v + 5, 4, 3)
      }
    }
    for (const [x, y, w] of [
      [-18, 10, 6],
      [-12, 16, 5],
      [-6, 18, 6],
      [2, 21, 6],
      [10, 23, 4],
      [17, 26, 6],
      [29, 29, 7],
      [41, 31, 5],
      [51, 32, 4],
    ]) {
      stonelet(a.x + x, a.y + y, w)
    }
  }
  // Short eddies and foam at the waterline, breaking up the straight sprite edge.
  const sources = [[-88], [2], [-45, 45], [], [], [0]][a.n]
  for (const pos of sources) {
    const radius = [32, 22, 14, 0, 0, 39][a.n]
    for (let i = 0; i < (a.n === 0 ? 26 : 46); i++) {
      const dy = floor(19 * rnd(pos, i, s + 10) ** 1.8)
      const y = a.y + dy,
        x =
          a.x +
          pos +
          floor((rnd(i, pos, s + 72) * 2 - 1) * radius) +
          round(dy * (a.n === 1 ? 1.15 : 0.27))
      const w = 2 + floor(rnd(i, pos, s) * 9)
      if (waterDepth(x, y) < 5) continue
      const foam = dy < 7 && a.n !== 0
      span((x - w / 2) | 0, y, w, water[foam ? 8 + (i % 3) : 4 + (i % 4)])
    }
  }
}
function road(m, x, y) {
  let closest = 58
  if (m.features)
    for (const a of m.features) {
      if (abs(x - a.sx) > 208 || abs(y - a.sy) > 98) continue
      closest = min(closest, 3 + m.pathDistance(a, x, y))
      if (a.n === 7) closest = min(closest, 6 + Math.hypot(x - a.x, max(0, a.y - 32 - y, y - a.y + 7)))
    }
  return min(closest, mainRoad(m, x, y))
}
function mainRoad(m, x, y) {
  const p = m.atlas ? (y >> 6) * m.width + (x >> 6) : cell(x, y),
    link = m.links.get(p)
  if (!link) return 58
  const u = (x % 64) - 32 + 9 * (noise(y / 73, x / 96, m.seed + 230) - 0.5),
    v = (y % 64) - 32 + 9 * (noise(x / 77, y / 93, m.seed + 332) - 0.5)
  if ((link[0] && v < 0) || (link[2] && v >= 0)) {
    if ((link[3] && u < 0) || (link[1] && u >= 0)) return min(abs(u), abs(v))
    return abs(u)
  }
  if ((link[3] && u < 0) || (link[1] && u >= 0)) return abs(v)
  return sqrt(u * u + v * v)
}
function cellColor(m, x, y, bank) {
  const s = m.seed,
    g = rnd(x, y, s)
  const l = m.atlas ? shoreline(m, x, y) : x - bank[0],
    r = m.atlas ? l : bank[1] - x,
    local = extra(m, x, y, noise),
    deep = max(local, min(l, r)),
    stream = deep > 0
  const grain = noise(x / 4, y / 3, s) - 0.5
  const q = noise(x / 17, y / 9, s + 29) - 0.5
  if (deep > -5) {
    const riff = noise(x / 19, y / 1.65, s + 2)
    const sw = noise(x / 72, y / 26, s + 3) - 0.5
    const riverCurrent = m.atlas ? max(0, 160 - l) : abs(x - (bank[0] + bank[1]) * 0.5)
    const current =
      local > 0
        ? lerp(max(0, 114 - deep * 1.6), riverCurrent, ease(min(1, max(0, min(l, r) / 78))))
        : riverCurrent
    if (stream) {
      const d = deep + q * 6 + grain * 2
      let a = 3.7 + sw * 2.15 + q * 0.72 + grain * 0.45 + (riff - 0.5) * 1.08
      a += max(0, (current - 70) / 72) * 1.5
      if (d < 34) a += 0.65
      if (d < 13 + 10 * sw) a += 1.2
      if (d < 5 + sw) a += 0.8
      if (d < 1.3) a = 3
      if (riff > 0.86 && noise(x / 45, y / 21, s + 11) > 0.4) a += 2.7
      if (riff > 0.94) a += 1.2
      if (deep < 16 && q < -0.06) a -= 2.4
      if (local > 0)
        for (const at of m.waterSites) {
          const dx = x - at.x,
            dy = y - at.y
          if (abs(dx) > 365 || abs(dy) > 322) continue
          const dx0 = at.n === 2 ? abs(dx) - 45 : at.n === 1 ? dx - 5 : dx
          const reach = at.n === 5 ? 63 : at.n === 2 ? 22 : 41
          if (at.n !== 0 && dy > -7 && dy < reach) {
            const spread = (at.n === 1 ? 17 : at.n === 2 ? 13 : 39) + dy * 0.37
            const fan = abs(dx0 - (at.n === 1 ? 1.4 : 0.3) * dy) / spread
            if (fan < 1.03 && riff + sw * 0.26 > 0.28 + (dy / reach) * 0.52)
              a += 1.75 + (riff > 0.65 ? 1.25 : 0)
          }
          if (at.n === 5 && dy < -20 && dy > -154) a -= 1.05
          if (at.n === 0 && dy < 2 && dy > -42 && abs(dx + 82) < 54) a -= 1.32
          if (at.n === 2 && deep < 30) a -= 0.62
          if (d > 1 && d < 3 && riff > 0.45) a = 8
          if (at.n === 2 && a < 7) return tint(val(water, a), 0x3b524b, 0.2)
        }
      return val(water, a)
    }
  }
  const distance = road(m, x, y)
  const edge =
    distance - 22 + q * 9 + grain * 5 + 2 * (g - 0.5) + 5 * (noise(x / 49, y / 49, s + 12) - 0.5)
  const low = noise(x / 57, y / 42, s + 21) - 0.5,
    light = noise(x / 145, y / 115, s + 149) - 0.5
  const tone = light * 3.1 + low * 2 + q * 1.65 + grain * 0.95 + (g - 0.5) * 0.43
  if (edge < 0) {
    let t = 5.9 + 0.7 * tone + noise(x / 29, y / 13, s + 14) - 0.5
    if (edge > -7) t -= (edge + 7) * 0.46
    if (edge > -2) t -= 0.65
    return val(dirt, t)
  }
  const depth = -deep + grain * 2 + q * 4
  if (depth < 10) {
    const crack = noise(x / 5, y / 6, s + 30)
    if (depth < 1.2) return val(stone, 1.4 + 2 * crack)
    if (depth < 8)
      return val(stone, 1.6 + 3 * crack + grain * 1.6 + (r < l ? 0 : 0.55) + (depth > 5 ? 1 : 0))
    return val(grass, 2.8 + tone)
  }
  const t = 5.55 + tone + 0.35 * low + (depth < 24 ? -1.5 : 0) - (edge < 5 ? 0.85 : 0)
  return val(grass, t)
}
export function render(m, x0, y0, w, h, pic = new ImageData(w, h)) {
  const k = 160 / 128
  const pixels = new DataView(pic.data.buffer),
    s = m.seed
  const features = (m.markers || []).filter(
    (t) => t.x >= x0 - 425 && t.x <= x0 + w + 425 && t.y >= y0 - 335 && t.y <= y0 + h + 335
  )
  m = { ...m, features, pathDistance }
  if (m.atlas) {
    m.waterSites = m.waterSites.filter(
      (a) => a.x >= x0 - 580 && a.x <= x0 + w + 580 && a.y >= y0 - 485 && a.y <= y0 + h + 485
    )
  }
  function plot(x, y, c) {
    x -= x0
    y -= y0
    if (x >= 0 && x < w && y >= 0 && y < h) pixels.setUint32((y * w + x) * 4, (c * 256 + 255) >>> 0)
  }
  function mix(x, y, c, a) {
    if (x < x0 || x >= x0 + w || y < y0 || y >= y0 + h) return
    const b = pixels.getUint32(((y - y0) * w + x - x0) * 4) >>> 8
    plot(x, y, tint(b, c, a))
  }
  function span(x, y, n, c) {
    for (let i = 0; i < n; i++) plot(x + i, y, c)
  }
  function rect(x, y, dx, dy, c) {
    for (let j = 0; j < dy; j++) span(x, y + j, dx, c)
  }
  function line(x, y, u, v, c) {
    const n = max(abs(u - x), abs(v - y), 1)
    for (let i = 0; i <= n; i++) plot(round(x + ((u - x) * i) / n), round(y + ((v - y) * i) / n), c)
  }
  function shade(x, y, rx, ry, a, rough = 0) {
    for (let j = -ry - 4; j <= ry + 4; j++)
      for (let i = -rx - 7; i <= rx + 7; i++) {
        let f = (j / ry) ** 2 + ((i + j * 0.7) / rx) ** 2
        if (rough) f += rough * (noise((x + i) / 6, (y + j) / 4, s) + rnd(x + i, y + j, s) * 0.5 - 0.75)
        if (f < 1) mix(x + i, y + j, 0x211735, a * (f > 0.75 ? 0.62 : f > 0.35 ? 0.87 : 1))
      }
  }
  // Generate each cell at its native size, independent of screen or camera.
  for (let ty = floor(y0 / 64); ty <= floor((y0 + h - 1) / 64); ty++) {
    const top = max(ty * 64, y0),
      bot = min(ty * 64 + 64, y0 + h)
    for (let y = top; y < bot; y++) {
      const bank = m.atlas ? null : banks(m, y)
      for (let tx = floor(x0 / 64); tx <= floor((x0 + w - 1) / 64); tx++)
        for (let x = max(x0, tx * 64); x < min(x0 + w, tx * 64 + 64); x++)
          plot(x, y, cellColor(m, x, y, bank))
    }
  }
  function stonelet(x, y, n, t = 0) {
    const ht = max(1, round(n * 0.57)),
      a = stone
    span(x - n - 2, y, n * 2 + 1, a[0])
    for (let j = 0; j <= ht; j++) {
      const ww = round(n * (1 - 0.42 * (j / ht) ** 2)),
        light = round(ww * (0.23 - j / ht))
      span(x - ww, y - j, ww * 2 + 1, val(a, (j === ht ? 6 : j === 0 ? 2 : 4) + t))
      span(x - ww, y - j, ww + light, val(a, (j === ht ? 5 : j === 0 ? 1 : 2) + t))
      if (j === ht) span(x - light - 1, y - j, 2, val(a, 7 + t))
    }
  }
  function grassFan(x, y, v, bright) {
    const t = rnd(x, y, s + 10),
      n = 2 + floor(t * 4)
    for (let a = 0; a < 2; a++) {
      for (let j = 0; j < n; j++) {
        const dx = j - floor(n / 2),
          u = x + dx * 2,
          dy = floor(rnd(x, j + y, s + 83) * 2)
        const tall = max(2, round((v - abs(dx) * 0.6) * (0.55 + 0.45 * rnd(x, j + y, s + 7))))
        let x1 = u + dx + floor(rnd(x, j + y, s) * 4) - 1
        const c = val(tuft, bright + rnd(x, y + j, s + 50) * 2)
        if (!a) {
          line(u - 2, y + dy, x1 - 1, y - tall + dy + 1, tuft[bright > 3 ? 2 : 1])
          span(u - 3, y + dy + 1, 4, tuft[bright > 3 ? 2 : 1])
        } else {
          line(u - 1, y + dy, x1, y - tall + dy, c)
          line(u, y + dy, x1, y - tall + dy + 2, val(tuft, bright - 2))
        }
      }
    }
  }
  function flower(x, y, blue) {
    const c = blue ? [0x313158, 0x5a78b3, 0x8dbaed, 0xffedbf] : [0x622f3b, 0xd87637, 0xffb643, 0xffe885]
    span(x - 2, y, 5, c[0])
    span(x - 1, y + 1, 3, c[0])
    span(x - 1, y - 1, 3, c[1])
    span(x - 1, y, 3, c[2])
    plot(x + 1, y - 1, c[3])
    plot(x - 1, y - 2, c[2])
    plot(x, y, c[3])
  }
  // Fine ground cover on stable world coordinates, including neighbour overhang.
  for (let j = floor((y0 - 32) / 8); j <= (y0 + h + 32) / 8; j++)
    for (let i = floor((x0 - 32) / 10); i <= (x0 + w + 32) / 10; i++) {
      const x = i * 10 + floor(rnd(i, j, s) * 10),
        y = j * 8 + floor(rnd(i, j, s + 1) * 8)
      const t = rnd(i, j, s + 2),
        v = rnd(i, j, s + 23),
        bank = m.atlas ? null : banks(m, y)
      const d = max(extra(m, x, y, noise), m.atlas ? shoreline(m, x, y) : min(x - bank[0], bank[1] - x)),
        a = road(m, x, y)
      if (d > 0) {
        if (d < 7 && t > 0.58) stonelet(x, y, 2 + floor(v * 6))
        if ((d < 23 && t > 0.75) || t > 0.956) {
          const b = round(9 + v),
            len = round(2 + v * 12)
          span(x - 2, y + 1, len + 1, water[5])
          span(x, y, len, water[b])
          span(x - 5, y + 2, 3, water[b - 1])
          if (t > 0.99) {
            span(x + 4, y - 2, 4, 0xfff1c9)
            span(x + 5, y - 3, 1, 0xfff1c9)
          }
        }
      } else if (a < 21) {
        if (t > 0.66) span(x - 1, y, 2 + floor(4 * v), val(dirt, t > 0.92 ? 8 : 4))
        if (t > 0.962) {
          stonelet(x, y, 1 + floor(v * 2), 0.65)
          span(x - 4, y + 1, 2, dirt[2])
        }
      } else if (d > -11 && a > 30) {
        if (t > 0.44) stonelet(x, y, 2 + floor(v * 7))
      } else {
        const wet = d > -20,
          edge = a < 28,
          cluster = noise(x / 49, y / 32, s + 88)
        if (t > (wet ? 0.28 : edge ? 0.57 : 1.07 - 0.36 * cluster)) {
          grassFan(x, y, (wet ? 8 : 3) + round(v * 5), 2.8 + v * 2)
          if (cluster > 0.69 && t > 0.74 && a > 29) {
            for (let f = 0; f < 1 + 4 * v; f++)
              flower(
                x + floor(rnd(x + f, y, s) * 13) - 6,
                y - floor(rnd(x, y + f, s + 33) * 7) - 1,
                cluster > 0.76
              )
          }
        } else if (t > 0.31) {
          span(x, y, 2 + round(v * 4), val(grass, 4 + 2 * v))
          span(x + 2, y - 1, round(v * 3), val(grass, 6 + 2 * v))
        }
      }
    }
  // BRIDGE
  for (const [x, cy] of m.bridges) if (cy > y0 - 100 && cy < y0 + h + 100) bridge(x - 25, cy, 370)
  function bridge(x, y, len) {
    const arch = (i) => y - round(6 * sin((i / len) * Math.PI))
    const c = timber
    for (let i = 39; i < len - 20; i += 72) {
      const u = x + i,
        t = arch(i) + 38
      for (let j = 0; j < 26; j++) {
        const a = u - 6 + round(((rnd(j, i, s) - 0.5) * j) / 4)
        for (let r = 0; r < 14; r++) mix(a + r, t + j, 0x2d1b34, 0.88 - j * 0.025)
        if (j % 6 === 5) span(a - 2, t + j, 13, water[4])
      }
    }
    for (let i = 0; i < len; i++) {
      let a = x + i,
        b = arch(i)
      const limit = 54 + round(noise(i / 11, y, s) * 8)
      for (let j = -12; j < limit; j++) {
        const dark = noise(i / 37, j / 2, s + 12)
        mix(a - 7, b + j, 0x16112c, (j > 45 ? 0.23 : 0.44) + 0.18 * dark)
      }
    }
    for (let i = 0; i < len; i++) {
      const a = x + i,
        b = arch(i),
        board = floor(i / 15),
        k = i % 15
      const tone = (rnd(board, y, s) - 0.5) * 1.08
      for (let j = -28; j <= 30; j++) {
        let t =
          k === 0
            ? 1
            : k === 1
              ? 3
              : k === 14
                ? 7
                : 5.4 + tone + (noise(a / 2, (b + j) / 13, s) - 0.5) * 2
        if (j < -20 || j > 25) t -= 1
        if (j > -20 && j < 21 && (k === 14 || k === 0) && rnd(board, floor(j / 7), s) > 0.72)
          t = k === 14 ? 5 : 3
        if ((j === -21 || j === 20) && (k === 3 || k === 11)) t = 1
        plot(a, b + j, tint(val(c, t), 0x86737a, 0.17))
      }
      for (let j = 0; j < 11; j++) plot(a, b + 30 + j, c[[7, 5, 4, 3, 3, 2, 1, 3, 2, 1, 0][j]])
      for (const j of [-39, -28, 22]) {
        const ht = j === -28 ? 3 : 7
        for (let k = 0; k < ht; k++) plot(a, b + j + k, c[[1, 7, 6, 5, 4, 2, 1][k]])
      }
    }
    for (let i = 5; i < len; i += 72)
      for (const f of [-1, 1]) {
        const px = x + i,
          py = arch(i)
        if (f === 1 && i > 5 && i < len - 5) {
          for (let dir of [-1, 1])
            for (let j = 0; j < 6; j++)
              line(px + dir * 5, py + 53 + j, px + dir * 19, py + 37 + j, c[[1, 4, 4, 3, 2, 0][j]])
          rect(px - 6, py + 35, 14, 21, c[0])
          rect(px - 4, py + 39, 10, 15, c[2])
          rect(px + 3, py + 40, 2, 15, c[4])
          rect(px - 6, py + 48, 14, 3, c[0])
          span(px - 5, py + 49, 12, 0x574155)
          span(px - 13, py + 55, 12, water[6])
          span(px - 4, py + 56, 15, water[7])
        }
        const a = x + i,
          base = arch(i) + f * 29 + (f < 0 ? 1 : 13)
        rect(a - 6, base - 29, 13, 31, c[0])
        rect(a - 4, base - 28, 10, 28, c[3])
        rect(a + 2, base - 28, 3, 27, c[5])
        rect(a, base - 26, 1, 23, c[4])
        rect(a - 7, base - 30, 15, 6, c[1])
        rect(a - 6, base - 31, 13, 5, c[5])
        rect(a - 4, base - 32, 9, 2, c[1])
        span(a - 4, base - 30, 7, c[6])
        span(a - 3, base - 28, 5, c[7])
        span(a + 1, base - 27, 4, c[6])
        span(a - 4, base - 31, 10, c[8])
        span(a - 2, base - 29, 6, c[3])
        for (let j = 0; j < 2; j++) {
          const k = base - 22 + j * 13
          rect(a - 6, k, 13, 5, c[0])
          span(a - 5, k + 1, 11, 0x88606a)
          span(a - 5, k + 2, 11, 0x49364c)
          span(a - 4, k + 3, 11, 0x35273b)
          span(a + 2, k + 1, 4, 0xdfad79)
          plot(a, k + 2, c[7])
        }
      }
  }
  const forest = m.woodland.filter(
    (t) => t.x >= x0 - 210 && t.x <= x0 + w + 210 && t.y >= y0 - 70 && t.y <= y0 + h + 210
  )
  for (const { x, y } of forest) {
    shade(x - round(26 * k), y - round(7 * k), round(57 * k), round(23 * k), 0.61, 0.8)
    shade(x - round(6 * k), y - 1, round(24 * k), round(8 * k), 0.68, 0.48)
  }
  for (const a of features) {
    const { x, y, width, n } = a
    if (n === 0 || n === 2 || n === 4) {
      // Short contact shadow under the threshold. Use the same footprint for a given height.
      const base = round(a.art.h * (n === 0 ? 1.37 : n === 2 ? 0.92 : 1.04))
      shade(x - 8, y - 11, round(base * 0.57), round(base * 0.113), 0.48, 0.5)
      shade(x, y - 6, round(base * 0.48), round(base * 0.047), 0.65, 0.21)
    } else {
      shade(x - 9, y - 10, round(width * 0.57), round(width * 0.112), 0.48, 0.5)
      shade(x, y - 6, round(width * 0.48), round(width * 0.05), 0.65, 0.21)
    }
    if (m.waterSites.includes(a)) {
      paint(a, {
        s,
        span,
        rect,
        plot,
        line,
        mix,
        stonelet,
        grassFan,
        noise,
        rnd,
        water,
        tuft,
        stone,
        val,
      })
    }
    if (n === 7) {
      // Worn paving leads into the opening and breaks up in the grass beyond.
      for (let j = 0; j < 11; j++)
        for (let u = 0; u < 3; u++) {
          const q = rnd(j, u, s + 32),
            py = y - 83 + 8 * j
          if (q < (j < 2 ? 0.65 : j < 4 ? 0.38 : j < 7 ? 0.18 : 0.04)) continue
          const px =
            x - 21 + 14 * u + (j % 2 ? 3 : -2) + round(1.8 * q) + round(max(0, 7 - j) ** 2 * 0.27)
          const len = round(8 + q * 5)
          rect(px, py, len, 5, stone[1])
          rect(px, py, len, 4, stone[3 + round(q)])
          span(px + 1, py, len - 2, stone[q > 0.7 ? 6 : 5])
          span(px + 1, py + 4, len - 1, stone[2])
          if (q > 0.85 || j < 3) grassFan(px + 1, py + 5, 5, 3)
        }
    }
  }
  return pic
}
