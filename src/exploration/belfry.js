import { at, X, Y, directions } from '../dungeon/layout.ts'
import { backdrop } from './water.ts'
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
  // Fit the end blocks to the existing 32 px masonry courses.
  // Coordinates run inwards from the outside edge of each wall return.
  function finishBelfryWall(g, u, base) {
    const ink = '#1e1531',
      grout = '#291c40',
      deep = '#2c2043',
      low = '#382d50',
      mid = '#4a3d63'
    const face = '#584b76',
      lip = '#74638f',
      glint = '#9983a7'
    const cut = (x, y, w, h, n, col) => {
      for (let i = 0; i < n; i++) {
        block(g, col, x + n - i, y + i, w - 2 * (n - i))
        block(g, col, x + n - i, y + h - 1 - i, w - 2 * (n - i))
      }
      block(g, col, x, y + n, w, h - 2 * n)
    }
    // A shallow footing on the masonry at the waterline.
    const sill = base - 23
    for (let i = -6; i <= 6; i++) {
      let x = u + i * 60 - 30,
        v = hash(x, sill)
      cut(x, sill, 61, 25, 2, ink)
      cut(x + 1, sill + 2, 59, 21, 1, deep)
      block(g, v < 0.5 ? low : '#3a2b58', x + 2, sill + 7, 57, 11)
      block(g, mid, x + 3, sill + 7, 54, 2)
      block(g, '#42375c', x + 2, sill + 2, 57, 3)
      block(g, face, x + 2, sill + 2, 56)
      block(g, lip, x + 4, sill + 2, 6 + Math.floor(32 * v))
      block(g, low, x + 2, sill + 4, 54)
      for (let j = 0; j < 11; j++) {
        let a = x + 3 + Math.floor(hash(j, x) * 50),
          b = sill + 9 + Math.floor(hash(x, j) * 11)
        block(g, [deep, low, mid, '#42375c'][j % 4], a, b, Math.floor(hash(x, j, 5) * 4) + 1, 1)
      }
      block(g, ink, x + 3, base - 2, 52, 3)
      ripple(g, x + 4, base + 1, 50)
    }
    for (const dir of [-1, 1]) {
      g.save()
      g.translate(u + dir * 402, 0)
      g.scale(-dir, 1)
      const left = dir < 0
      function stone(i, y, w, h, out, foot) {
        const s = hash(u, i, dir),
          x = out,
          r = x + w,
          a = x + (foot ? 14 : 10)
        const top = foot ? '#60517b' : s < 0.3 ? '#60517b' : face
        const end = left ? '#443461' : '#32224e'
        cut(x, y, w, h + 1, 3, ink)
        cut(x + 2, y + 1, w - 4, h - 2, 2, deep)
        cut(x + 2, y + 2, a - x + 1, h - 5, 1, end)
        block(g, left ? '#524174' : low, x + 2, y + 4, 2, h - 9)
        block(g, grout, x + 3, y + h - 5, a - x - 3, 2)
        cut(a, y + 1, r - a - 2, h - 3, 2, mid)
        cut(a + 1, y + 2, r - a - 4, h - 6, 2, top)
        // Inside the bevel use native stone samples, preserving the wall grain.
        const fragments = [
          [40, 0],
          [331, 1],
          [95, 2],
          [169, 3],
          [447, 4],
          [275, 5],
          [244, 6],
          [65, 7],
          [253, 8],
          [373, 9],
          [144, 10],
          [166, 11],
          [342, 12],
          [421, 13],
          [247, 14],
          [272, 15],
        ]
        const [sx, sy] = fragments[Math.floor(hash(i, u, dir) * 16)]
        const tw = r - a - 6,
          th = h - 9
        g.drawImage(art.stonework, sx, sy * 32 + 4, tw, th, a + 2, y + 4, tw, th)
        block(g, '#42375c', a + 2, y + h - 6, r - a - 6, 2)
        block(g, low, a + 2, y + h - 4, r - a - 5, 2)
        block(g, '#685983', a + 2, y + 2, r - a - 6, 2)
        block(g, left ? lip : '#685983', a + 1, y + 4, 2, h - 11)
        block(g, left ? glint : lip, a + 2, y + 3, 1, Math.floor(s * 9) + 4)
        block(g, lip, a + 3, y + 2, 5 + Math.floor(s * 8))
        block(g, '#685983', x + 3, y + 2, a - x - 3)
        for (let j = 0; j < 9; j++) {
          let b = a + 4 + Math.floor(hash(y, j, x) * (r - a - 11)),
            c = y + 5 + Math.floor(hash(j, y, u) * (h - 13))
          const tone = [mid, '#50436d', '#685983', face][j % 4]
          block(g, tone, b, c, 1 + Math.floor(hash(i, j, u) * 3), 1)
          if (j % 4 === 3) block(g, tone, b, c + 1, 2, 1)
        }
        if (s < 0.35) {
          const k = a + 7 + Math.floor(s * 40)
          block(g, low, k, y + 1, 6, 2)
          block(g, mid, k + 2, y + 3, 3, 2)
          block(g, lip, k + 3, y + 5, 2)
        }
        if (s > 0.6) {
          block(g, deep, r - 9, y + h - 4, 6, 2)
          block(g, mid, r - 6, y + h - 6, 4, 2)
        }
      }
      for (let i = 1; i <= 12; i++) {
        const v = hash(u, i, dir)
        stone(i, sill - 32 * i, (i % 2 ? 47 : 34) + Math.floor(v * 5), 32, Math.floor(v * 3), false)
      }
      stone(0, sill, 62, 25, -5, true)
      cut(-4, sill + 1, 60, 7, 1, ink)
      cut(-3, sill + 2, 58, 4, 1, mid)
      block(g, lip, 9, sill + 2, 44)
      block(g, glint, 10, sill + 2, 13)
      block(g, deep, -2, base - 4, 55, 4)
      block(g, ink, -2, base - 1, 54, 3)
      ripple(g, -10, base + 2, 66)
      g.restore()
    }
  }
  // 64 px deck modules. The dungeon itself supplies the ground, water and bridge masks.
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
  function waterPier(g, x, y, win = false, flip = false, depth = 44) {
    const a = art[win ? 'window' : 'pier'],
      u = x - (a.width >> 1),
      v = y - a.height
    // Reflections are small, solid clusters below the waterline.
    for (let i = 0; i < 44; i++) {
      let dx = Math.round(hash(x + i, y) * a.width * 0.78) - Math.floor(a.width * 0.39)
      let dy = Math.floor(hash(x, y + i) * (depth - 4))
      block(
        g,
        ['#142042', '#1c2756', '#293064', '#2b3d75', '#334b82'][i % 5],
        x + dx,
        y + dy,
        3 + Math.floor(hash(i, x) * 12),
        1 + Number(i % 5 === 1)
      )
    }
    reflection(
      g,
      x,
      y + 1,
      a.width - 8,
      depth - 2,
      ['#0b1732', '#16244b', '#2a305c', '#353761', '#454670'],
      x
    )
    ripple(g, u, y, a.width - 4)
    g.save()
    if (flip) {
      g.translate(x * 2, 0)
      g.scale(-1, 1)
    }
    g.drawImage(a, u, v)
    // The ordinary visit has clouded sky beyond the two lights.
    if (win && !art.moon) cloudPane(g, u, v)
    g.restore()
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
    const piers = []
    const stone = g.createPattern(art.stonework, 'repeat')
    for (const r of m.rooms) {
      let y = Y(r.center),
        x = X(r.center)
      while (base.has(at(x + 3, y - 1))) y--
      const u = cx(r.center),
        v = y * 64
      if (y < 10) {
        const top = v - 55
        block(g, stone, u - 391, top - 380, 782, 380)
        finishBelfryWall(g, u, top)
        for (const delta of [-377, -106, 90, 319])
          piers.push({ x: u + delta, y: top + (delta === -106 ? 16 : 7), flip: delta < 0, depth: 36 })
        piers.push({ x: u - 242, y: top + 3, win: true })

        if (r.id === 1)
          for (let z of [u - 33, u + 193])
            for (let l = 0; l < 11; l++) g.drawImage(art.chain, z, top - 340 + l * 32)
      } else {
        for (let shift of r.id === 5 ? [-220, 211] : [-318, -168, 174, 326]) {
          piers.push({ x: u + shift, y: v - (shift < 0 ? 32 : 24), flip: shift > 0, depth: 21 })
        }
      }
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
      ctx.drawImage(art.coping, k * 64, 0, 64, 16, -32, -32, 64, 16)
      ctx.restore()
    }
    function pavement(ctx, ground) {
      const tile = ctx.createPattern(art.flagstones, 'repeat')
      for (const p of ground) {
        const x = X(p) * 64,
          y = Y(p) * 64
        if (!ground.has(p + 80)) {
          ctx.drawImage(art['quay-face'], x % 512, 0, 64, 64, x, y + 64, 64, 64)
          ripple(ctx, x, y + 117, 57)
        }
      }
      for (const p of ground) block(ctx, tile, X(p) * 64, Y(p) * 64, 64, 64)
      for (const p of ground) {
        for (let dir = 0; dir < 4; dir++) if (!ground.has(p + directions[dir])) edge(ctx, p, dir)
        if (!ground.has(p + 80) && hash(p, 113) < 0.24 && hash(p - 1, 113) >= 0.24)
          ctx.drawImage(art.lichen, cx(p) - 64, cy(p) + 9)
        if (!ground.has(p - 80) && hash(p, 117) < 0.22 && hash(p - 1, 117) >= 0.22)
          ctx.drawImage(art.lichen, cx(p) - 64, cy(p) - 37)
      }
    }
    pavement(g, wet)
    pavement(restored, base)
    for (const p of m.bridges) {
      const x = X(p),
        y = Y(p)
      if (!m.vertical.has(p) && !m.bridges.has(p + 80) && !m.bridges.has(p - 1)) {
        for (let side of [-1, 1])
          for (let z of [-1, 1]) {
            const col = x + 1 + side * 2,
              row = y - 1
            if (!base.has(at(col, row + z * 2)))
              piers.push({ x: col * 64 + 32, y: row * 64 + 32 + z * 159, flip: side > 0 })
          }
      }
    }
    // Keep the two deck states below one shared set of complete foreground sprites.
    // Reject a pier whose silhouette crosses an actual deck, including the drained one.
    const safe = piers.filter((p) => {
      const image = art[p.win ? 'window' : 'pier']
      for (let x = (p.x - image.width / 2) >> 6; x <= (p.x + image.width / 2) >> 6; x++)
        for (let y = (p.y - image.height) >> 6; y <= (p.y + 4) >> 6; y++)
          if (base.has(at(x, y))) return false
      return true
    })
    return { ox, oy, water: g.canvas, bridge: restored.canvas, crossing, piers: safe }
  }
  function terrainView(ctx, terrain, ox, oy, drained, layers) {
    ctx.drawImage(terrain.water, terrain.ox - ox, terrain.oy - oy)
    const r = terrain.crossing
    if (drained) ctx.drawImage(terrain.bridge, r.x - ox, r.y - oy)
    ctx.save()
    ctx.translate(-ox, -oy)
    for (const p of terrain.piers) {
      if (p.x - ox < -94 || p.x - ox > 764 || p.y - oy < -56 || p.y - oy > 734) continue
      if (layers)
        layers.push([
          p.y - oy,
          () => {
            ctx.save()
            ctx.translate(-ox, -oy)
            waterPier(ctx, p.x, p.y, p.win, p.flip, p.depth)
            ctx.restore()
          },
        ])
      else waterPier(ctx, p.x, p.y, p.win, p.flip, p.depth)
      if (p.win) for (let i = 0; i < 5; i++) ripple(ctx, p.x - 14, p.y + 3 + i * 9, 24 - i * 3, true)
    }
    ctx.restore()
  }

  function cloudPane(g, u, v) {
    const bands = ['#443f87', '#514d96', '#605ba5', '#6865b1', '#7a78bd']
    for (const mid of [57, 96]) {
      for (let h = 0; h < 43; h++) {
        const radius = Math.min(10, 1 + Math.floor(0.8 * h))
        for (let dx = -radius; dx <= radius; dx++) {
          const x = mid + dx
          const ridge = Math.round(2 * Math.sin(x * 0.24) + Math.sin(x * 0.13))
          let col = bands[Math.min(4, Math.floor((h + ridge + 3) / 10))]
          if (h > 29 + ridge) col = '#4a478c'
          if (h > 35 - ridge) col = '#352f66'
          if (h > 40 + Math.sign(ridge)) col = '#252049'
          block(g, col, u + x, v + 66 + h)
        }
      }
    }
  }
  return { field, terrainView }
}
