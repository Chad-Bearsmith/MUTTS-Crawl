import { at, X, Y, directions } from '../dungeon/layout.ts'
import { backdrop, waterX } from './water.ts'
export function masonry(art) {
  // Approved 09b/09c water pass, adapted for camera-local terrain.
  // Native, stationary highlights. The broken bands pick up the material above the water.
  function reflection(g, x, y, width, height, colors, seed) {
    for (let i = 0; i < height; i++) {
      const u = hash(x, i, seed),
        v = hash(i, seed, y)
      if (v < 0.17 + (i / height) * 0.23) continue
      const crest = hash(i >> 2, x, seed)
      const shift = Math.round(7 * Math.sin(0.53 * i + seed) + 6 * (u - 0.5))
      const radius = Math.round(((0.38 + 0.6 * crest) * width) / 2)
      let a = x + shift - radius + Math.floor(7 * u)
      const end = x + shift + radius
      while (a < end) {
        const w = Math.min(end - a, 3 + Math.floor(hash(a, i, seed) * 12))
        const grade = Math.min(
          colors.length - 1,
          Math.max(
            0,
            Math.floor(
              colors.length * (0.26 * v + 0.32 * hash(a, seed, i) + 0.6 * crest - (0.45 * i) / height)
            )
          )
        )
        block(g, colors[grade], a, y + i, w)
        if (w >= 7 && crest > 0.63) block(g, colors[Math.max(grade - 1, 0)], a + 2, y + i + 1, w - 4)
        a += w + 2 + Math.floor(hash(i, a, seed) * 6)
      }
    }
  }
  const cx = (p) => X(p) * 64 + 32,
    cy = (p) => Y(p) * 64 + 32
  function surface(w, h) {
    const a = document.createElement('canvas')
    a.width = w
    a.height = h
    const g = a.getContext('2d')
    if (!g) throw Error('Unable to allocate terrain')
    g.imageSmoothingEnabled = false
    return g
  }
  function hash(x, y, n = 0) {
    let t = Math.imul(x + 31, 177301) + Math.imul(y + 81, 49741) + Math.imul(n, 77777)
    t = Math.imul(t ^ (t >>> 16), 0x45d9f3b)
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296
  }
  function block(g, color, x, y, w = 1, h = 1) {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  function ripple(g, x, y, span, shine = false) {
    const a = shine
      ? ['#4c75b3', '#8aa1df', '#c1cced', '#ffdfc2']
      : ['#19275a', '#284670', '#30588e', '#5386a9']
    for (let i = 0; i < span * 0.41; i++) {
      const q = hash(x, i, y),
        u = x + Math.round(hash(y, i, x) * span),
        v = y + Math.floor(hash(i + x, y) * 7)
      block(g, a[Math.floor(q * 4)], u, v, 1 + Math.floor(hash(x, y, i) * 7), i % 11 === 0 ? 2 : 1)
    }
  }
  function waterPier(g, p) {
    const { x, y, flip, kind } = p,
      a = art[kind],
      u = x - (a.width >> 1)
    for (let i = 0; i < 19; i++)
      block(
        g,
        ['#111634', '#1c1b36', '#201b34', '#2c2844'][i % 4],
        x + Math.round((hash(x + i, y) - 0.5) * a.width * 0.8),
        y + Math.floor(hash(x, y + i) * 14),
        3 + Math.floor(hash(i, x) * 9)
      )
    reflection(
      g,
      x,
      y + 1,
      a.width - 3,
      18,
      kind === 'basalt'
        ? ['#0f1532', '#191634', '#251935', '#37203b', '#492738']
        : ['#131833', '#201634', '#381b3a', '#623141', '#934140'],
      y
    )
    ripple(g, u, y - 3, a.width - 4)
    g.save()
    if (flip) {
      g.translate(x * 2, 0)
      g.scale(-1, 1)
    }
    g.drawImage(a, u, y - a.height)
    g.restore()
  }
  function basaltColumn(g, x, y, w, b) {
    const r = w >> 1
    const side = [
      '#1b1029',
      '#23122c',
      '#2c1631',
      '#381b3a',
      '#46223e',
      '#512740',
      '#623141',
      '#80403d',
      '#934140',
      '#bc623c',
    ]
    for (let j = -r; j <= r; j++) {
      const crown = Math.round((r - Math.abs(j)) * 0.33),
        f = y + crown
      block(g, side[0], x + j, y - crown - 1, 1, b - y + crown + 1)
      if (Math.abs(j) === r) continue
      const tone = j < 0 ? 4 : 3
      block(g, side[j < 0 ? 6 : 5], x + j, y - crown, 1, 2 * crown + 1)
      block(g, side[j < 0 ? 9 : 8], x + j, f, 1, 2)
      for (let k = f + 2; k < b; k++) {
        const n =
          hash((x + j) >> 1, k >> 2, x) * 0.85 +
          hash(x + j, k) * 0.4 +
          hash((x + j) >> 2, k >> 3, y) * 1.1 -
          1.17
        const rim = (j === 0 || j === 1 - r) && k < f + 42 ? 3 : 0
        const warm = k < f + 17 ? 1 : 0
        const band = (k - hash(x, y) * 27) % 61
        const crack = band >= 0 && band < 1.3 && hash(x + j, 2) > 0.36 ? 1 : 0
        block(g, side[Math.max(1, tone + rim + warm - crack + Math.round(n))], x + j, k)
      }
    }
  }
  function field(m, ox, oy) {
    const g = surface(1536, 1280),
      base = m.ground,
      wet = new Set([...base].filter((p) => !m.flood.has(p)))
    const x0 = Math.min(...[...m.flood].map(X)) * 64,
      y0 = Math.min(...[...m.flood].map(Y)) * 64
    const width = (Math.max(...[...m.flood].map(X)) + 1) * 64 - x0,
      height = (Math.max(...[...m.flood].map(Y)) + 1) * 64 - y0
    const crossing = { x: x0 - 64, y: y0 - 64, w: width + 128, h: height + 192 }
    g.translate(-ox, -oy)
    backdrop(g, art.water, ox, oy)
    const right = Math.max(...m.rooms.map((r) => cx(r.center)))
    const piers = []
    for (const r of m.rooms) {
      let y = Y(r.center),
        x = X(r.center)
      while (base.has(at(x + 3, y - 1))) y--
      const u = cx(r.center),
        v = y * 64
      if (y < 10) {
        const a = art[r.id === 1 ? 'waterworks' : 'kiln'],
          l = u - 528,
          t = v - 352
        g.drawImage(a, l, t)
        for (const dir of [-1, 1]) {
          const seam = u + dir * 528
          g.save()
          g.translate(seam * 2, 0)
          g.scale(-1, 1)
          const w = (dir === -1 && r.id === 0) || (dir === 1 && u === right) ? 500 : 48
          const crop = dir === -1 ? 0 : 1056 - w
          g.drawImage(a, crop, 0, w, 352, l + crop, t, w, 352)
          g.restore()
        }
        // The two surfaces use the same native palette. Break the join on the wave crests.
        for (let i = -576; i < 576; i += 2) {
          const x = u + i,
            crest = Math.floor(4 * Math.sin(x / 17) + 2 * Math.sin(x / 6) + hash(i, 7) * 3)
          const edge = v - 12 + crest
          g.drawImage(art.water, waterX(art.water, x), edge + 256, 2, v - edge, x, edge, 2, v - edge)
          for (let j = 1; j < 5; j++)
            if (hash(x >> 3, j, 25) < 0.37) {
              const y = edge - 3 * j
              g.drawImage(art.water, waterX(art.water, x), y + 256, 2, 2, x, y, 2, 2)
            }
        }
        const streams = r.id === 1 ? [830, 913] : [200]
        for (const spout of streams)
          reflection(
            g,
            l + spout,
            v - 23,
            47,
            59,
            ['#112445', '#12325a', '#154774', '#1c608f', '#2583aa', '#31a3ce'],
            spout
          )
        if (r.id !== 1)
          reflection(g, u, v - 17, 89, 36, ['#261936', '#462038', '#633444', '#80403d', '#934140'], u)
      } else {
        for (const dx of [-310, -182, 205, 321]) {
          const kind = Math.abs(dx) > 260 ? 'basalt' : 'mooring'
          addPier(u + dx, v - (kind === 'basalt' ? 28 : 55), kind, dx > 0)
        }
      }
    }
    // Stagger the hexagonal basalt shafts over the joints between chambers.
    for (const seam of [
      144,
      ...m.rooms.filter((r) => Y(r.center) === 8).map((r) => cx(r.center) + 528),
    ]) {
      for (const [dx, w, tip, foot] of [
        [-38, 47, -183, 158],
        [31, 55, -172, 161],
        [0, 52, -155, 203],
        [-53, 28, -68, 211],
        [54, 29, 2, 208],
        [-23, 42, 58, 227],
        [18, 43, 98, 233],
        [44, 31, 180, 239],
        [-56, 29, 153, 243],
        [-13, 39, 188, 245],
        [18, 32, 209, 246],
      ]) {
        basaltColumn(g, seam + dx, tip, w, foot)
      }
      reflection(g, seam, 246, 129, 43, ['#0f1532', '#191634', '#251935', '#37203b', '#492738'], seam)
      ripple(g, seam - 66, 245, 129)
    }
    function addPier(x, y, kind, flip) {
      const w = art[kind].width >> 1,
        h = art[kind].height
      for (let i = (x - w - 5) >> 6; i <= (x + w + 5) >> 6; i++)
        for (let j = (y - h - 12) >> 6; j <= (y + 10) >> 6; j++) if (base.has(at(i, j))) return
      if (
        piers.some(
          (p) => Math.abs(p.x - x) < w + (art[p.kind].width >> 1) + 5 && Math.abs(p.y - y) < h + 15
        )
      )
        return
      piers.push({ x, y, kind, flip })
    }
    const restored = surface(crossing.w, crossing.h)
    restored.drawImage(
      g.canvas,
      crossing.x - ox,
      crossing.y - oy,
      crossing.w,
      crossing.h,
      0,
      0,
      crossing.w,
      crossing.h
    )
    restored.translate(-crossing.x, -crossing.y)
    function edge(ctx, p, d) {
      const u = cx(p),
        v = cy(p),
        k = (p * 59) % 8
      ctx.save()
      ctx.translate(u, v)
      ctx.rotate((Math.PI / 2) * d)
      const start = !active.has(p + directions[(d + 3) % 4]) ? 16 : 0
      ctx.drawImage(art.coping, k * 64 + start, 0, 64 - start, 16, -32 + start, -32, 64 - start, 16)
      ctx.restore()
    }
    let active
    function pavement(ctx, ground) {
      active = ground
      const tile = ctx.createPattern(art.flagstones, 'repeat')
      for (const p of ground) {
        const x = X(p) * 64,
          y = Y(p) * 64
        if (!ground.has(p + 80)) {
          ctx.drawImage(art['quay-face'], x % 512, 0, 64, 46, x, y + 64, 64, 46)
          for (let d of [-1, 1])
            if (!ground.has(p + d)) {
              const ex = d === -1 ? x : x + 63
              block(ctx, '#181126', ex, y + 64, 1, 46)
              for (let i = 0; i < 3; i++) block(ctx, '#442037', ex - d, y + 65 + i * 15, 1, 13)
            }
          ripple(ctx, x, y + 108, 57)
        }
      }
      for (const p of ground) block(ctx, tile, X(p) * 64, Y(p) * 64, 64, 64)
      for (const p of ground) {
        for (let dir = 0; dir < 4; dir++) if (!ground.has(p + directions[dir])) edge(ctx, p, dir)
      }
    }
    pavement(g, wet)
    pavement(restored, base)
    // Keep both crossing states below the same depth-sorted scenery.
    const mid = [...m.flood].find((p) => directions.every((d) => m.flood.has(p + d)))
    const vertical = m.vertical.has(mid)
    for (const dir of [-1, 1])
      for (const side of [-1, 1]) {
        const x = cx(mid) + (vertical ? dir * 148 : dir * 52)
        const y = cy(mid) + (vertical ? side * 55 + 28 : side < 0 ? -122 : 218)
        addPier(x, y, 'mooring', dir === 1)
      }
    return { ox, oy, water: g.canvas, bridge: restored.canvas, crossing, piers }
  }
  function terrainView(ctx, terrain, ox, oy, drained, layers) {
    ctx.drawImage(terrain.water, terrain.ox - ox, terrain.oy - oy)
    const r = terrain.crossing
    if (drained) ctx.drawImage(terrain.bridge, r.x - ox, r.y - oy)
    for (const p of terrain.piers) {
      if (p.x - ox < -94 || p.x - ox > 764 || p.y - oy < -56 || p.y - oy > 734) continue
      const draw = () => {
        ctx.save()
        ctx.translate(-ox, -oy)
        waterPier(ctx, p)
        ctx.restore()
      }
      if (layers) layers.push([p.y - oy, draw])
      else draw()
    }
  }
  return { field, terrainView }
}
