function bind(local,assets){
  const ink=0x160e20,cream=0xffefd1
  const assert = (flag, note = 'invalid pixel') => {
    if (!flag) throw Error(note)
  }
  const image = (width, height) => ({ width, height, p: new Uint32Array(width * height) })
  const at = (d, x, y) => d.p[y * d.width + x] & 0xffffff
  const alpha = (d, x, y) => d.p[y * d.width + x] >>> 24
  function dot(d, x, y, c) {
    assert(
      x >= 0 &&
        y >= 0 &&
        x < d.width &&
        y < d.height &&
        Number.isInteger(x) &&
        Number.isInteger(y) &&
        Number.isInteger(c)
    )
    d.p[y * d.width + x] = c | 0xff000000
  }
  function box(d, x, y, w, h, c, r = 0) {
    for (let j = 0; j < h; j++) {
      let t = Math.max(0, r - Math.min(j, h - j - 1))
      for (let i = t; i < w - t; i++) dot(d, x + i, y + j, c)
    }
  }
  function paste(a, b, x0, y0, flip = false, k = 1) {
    for (let j = 0; j < a.height; j++)
      for (let i = 0; i < a.width; i++)
        if (alpha(a, i, j)) {
          const x = x0 + k * (flip ? a.width - 1 - i : i),
            y = y0 + k * j
          if (k === 1) dot(b, x, y, at(a, i, j))
          else box(b, x, y, k, k, at(a, i, j))
        }
  }
  function cut(d, x, y, w, h) {
    const a = image(w, h)
    for (let j = 0; j < h; j++)
      a.p.set(d.p.subarray((y + j) * d.width + x, (y + j) * d.width + x + w), j * w)
    return a
  }
  function scale(d) {
    const a = image(d.width * 2, d.height * 2)
    paste(d, a, 0, 0, false, 2)
    return a
  }
  const mix = (a, b, u) =>
    [16, 8, 0].reduce(
      (q, i) => q + (Math.round(((a >> i) & 255) * (1 - u) + ((b >> i) & 255) * u) << i),
      0
    )
  const measure = (s, f) =>
    [...s].reduce((n, c) => {
      assert(f[c], 'font ' + c)
      return n + 1 + f[c].w
    }, -1)
  // Hand-drawn bitmap type study. Rows are binary scan lines expressed in hex.
  function face(source, n) {
    const out = { ' ': { w: n === 9 ? 3 : 2, rows: [] } }
    for (const record of source.trim().split(/\s+/)) {
      const ch = record[0],
        raw = record.slice(1),
        vals = raw.match(/../g).map((k) => parseInt(k, 16))
      if (raw.length % 2 || vals.some((v) => !Number.isInteger(v)) || vals.length < n)
        throw Error(record)
      out[ch] = { rows: vals, w: Math.max(...vals).toString(2).length }
    }
    return out
  }
  const title = face(
    `
A1c366363637f636363 B7e6363637e6363637e C1f336060606060331e D7c666363636363667c
E7f6060607c6060607f F7f6060607c60606060 G1e336060676363331e H636363637f63636363
I0f060606060606060f J07030303030363361c K63666c78786c666363 L30303030303030303f
M63777f6b6b63636363 N6363737b6f67636363 O1c366363636363361c P7e6363637e60606060
Q1c36636363636f361f R7e6363637e6c666363 S1e3360603e0303633e T7f5d1c1c1c1c1c1c1c
U63636363636363361c V636363633636361c08 W636363636b6b7f7763 X6363361c1c1c366363
Y636336361c18181818 Z7f63060c183060637f
a00003e031f3333331f b30303e33333333333e c00001e33303030331e d03031f33333333331f
e00001e33333f30311e f070c1f0c0c0c0c0c0c g00001f333333331f031e h30303e333333333333
i030003030303030303 j030003030303030303030e k303033363c383c3633 l060606060606060603
m00007e6b6b6b6b6b6b n00003e333333333333 o00001e33333333331e p00003e333333333e3030
q00001f333333331f0303 r00001b1d1818181818 s00001f30301e03033e t0c0c1f0c0c0c0c0c07
u00003333333333331f v0000333333331e1e0c w000063636b6b6b6b36 x000033331e0c1e3333
y000033333333331f031e z00003f03060c18303f
01e333333333333331e 1060e1e06060606061f 21e333303060c18303f 33e0303060e0303331e
4060e1e3636667f0606 53f30303e030303331e 60e18303e333333331e 73f330306060c0c1818
81e3333331e3333331e 91e3333331f0303061c
/03030306060c0c1818 [070606060606060607 ]070303030303030307 .000000000000000303
-000000003f00000000 '030303000000000000 ·000000000303000000
`,
    9
  )
  const body = face(
    `
A0e11111f111111 B1e11111e11111e C0f10101010100f D1e11111111111e E1f10101e10101f
F1f10101e101010 G0f10101311110f H1111111f111111 I07020202020207 J0101010101110e
K11121418141211 L1010101010101f M111b1515111111 N11191515131111 O0e11111111110e
P1e11111e101010 Q0e11111115120d R1e11111e141211 S0f10100e01011e T1f040404040404
U1111111111110e V111111110a0a04 W1111111515150a X11110a040a1111 Y11110a04040404
Z1f01020408101f
a00000e010f110f b10101e1111111e c00000708080807 d01010f1111110f e00000e111f100e
f03040704040404 g00000f11110f010e h10101e11111111 i01000101010101 j0100010101010106
k0808090a0c0a09 l02020202020201 m00001a15151515 n00001e11111111 o00000e1111110e
p00001e11111e1010 q00000f11110f0101 r00000b0c080808 s00000f0806010e t04040f04040403
u0000111111110f v00001111110a04 w0000111115150a x0000110a040a11 y00001111110f010e
z00001f0204081f
00e11111111110e 102060202020207 20e11010204081f 31e01010e01011e 402060a121f0202
51f10101e01011e 60608101e11110e 71f010204040808 80e11110e11110e 90e11110f01020c
[07040404040407 ]07010101010107 /01010204040808 .00000000000001 ,0000000000000102
-0000000f000000 '01010100000000 ·00000001000000 (01020404040201 )04020101010204
+0004041f040400 !01010101010001 ?0e110102040004 :00010000000100
`,
    7
  )
  body['='] = { w: 5, rows: [0, 0, 31, 0, 31, 0, 0] }
  title['?'] = { w: 6, rows: [30, 51, 3, 6, 12, 12, 0, 12, 12] }
  const lum = (c) =>
    [0.2126, 0.7152, 0.0722].reduce((acc, v, i) => {
      const t = ((c >> [16, 8, 0][i]) & 255) / 255
      return acc + v * (t <= 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4)
    }, 0)

  function style(local) {
    const k = 0
    const leather = assets[local.slug + '-leather']

    const ink = 0x160e20,
      plum = 0x26172e,
      crease = 0x3b2435,
      wine = 0x5b3340
    const cream = 0xffefd1,
      parchment = 0xf8dbac,
      mint = portraits.actionColors[5],
      coral = 0xffad7a
    const palettes = [
      [ink, 0x582833, 0x955039, 0xc07a42, 0xf4b756, 0xffdf87, 0xfff2bf],
      [ink, 0x4c2835, 0x7f3e37, 0xac603e, 0xd88d4c, 0xffbf68, 0xffe4a3],
    ]
    const turquoise = portraits.actionColors
    const [gemBase, gemLight] = local.jewels
    const vermilion = [ink, 0x461932, 0x832d3d, 0xc85647, 0xfc7053, coral, 0xffe2a1]
    const face = [ink, 0x272139, 0x39304c, 0x51415a, 0x7e6271, 0xa88981, 0xefd6a3]
    const reflected = [ink, 0x422131, 0x6a3842, 0x97524a, 0xc47959, 0xe8a469, 0xffdb95]

    function brush(d, k) {
      const metal = palettes[k]
      function span(x, y, w, c) {
        box(d, x, y, w, 1, c)
      }
      function vspan(x, y, h, c) {
        box(d, x, y, 1, h, c)
      }
      function glyph(x, y, bits, swatch = metal, flip = false, up = false) {
        for (const [j, row] of bits.entries())
          for (const [i, cell] of [...row].entries()) {
            if (cell === '.' || cell === ' ') continue
            let col = swatch[parseInt(cell, 16)]
            assert(Number.isInteger(col), cell + ' ' + row)
            dot(d, x + (flip ? row.length - i - 1 : i), y + (up ? bits.length - j - 1 : j), col)
          }
      }
      // Use the existing bitmap type. Snap the shadow to one whole cell.
      function print(s, x, y, max, opt = {}) {
        const f = opt.big ? title : body,
          len = measure(s, f, 1, 1)
        assert(len <= max, s + ' exceeds ' + max)
        x -= opt.align === 'left' ? 0 : opt.align === 'right' ? len : Math.floor(len / 2)
        const c = opt.color ?? cream,
          shade = opt.shadow ?? ink
        if (d.printed) d.printed.push(s)
        for (let p of [1, 0]) {
          let u = x
          for (const ch of s) {
            const { w, rows } = f[ch]
            for (let j = 0; j < rows.length; j++) {
              const col = p
                ? shade
                : opt.big && j === 0
                  ? (opt.glint ?? cream)
                  : opt.big && j >= 8
                    ? (opt.last ?? parchment)
                    : c
              for (let i = 0; i < w; i++)
                if (rows[j] & (1 << (w - 1 - i))) {
                  if (!p && d.printed) {
                    const ratio = (lum(col) + 0.05) / (lum(at(d, u + i, y + j)) + 0.05)
                    if (ratio < d.least.ratio) d.least = { ratio, word: s }
                    d.letters.push([u + i, y + j, col])
                  }
                  dot(d, u + i + p, y + j + p, col)
                }
            }
            u += w + 1
          }
        }
      }
      function gem(x, y, big = false) {
        if (big)
          glyph(
            x - 4,
            y - 4,
            [
              '....0....',
              '...050...',
              '..05740..',
              '.0577640.',
              '057776630',
              '.0466630.',
              '..04330..',
              '...030...',
              '....0....',
            ],
            [ink, plum, metal[2], metal[3], metal[4], metal[5], gemBase, gemLight]
          )
        else glyph(x - 2, y - 2, ['..0..', '.020.', '02110', '.010.', '..0..'], [ink, gemBase, gemLight])
      }
      function pip(x, y, colors, ring = false) {
        const bright = ring
          ? ['...5...', '..555..', '.55115.', '5511155', '.44114.', '..444..', '...4...']
          : ['...0...', '..050..', '.06550.', '0555440', '.04430.', '..030..', '...0...']
        glyph(x - 3, y - 3, bright, colors)
      }
      function rail() {
        const L = k ? [ink, metal[3], metal[1], ink] : [ink, metal[4], metal[2], ink]
        L.forEach((c, i) => vspan(i, 0, 270, c))
        vspan(138, 0, 270, ink)
        vspan(139, 0, 270, metal[k ? 2 : 3])
        for (let n of [0, 269]) {
          span(0, n, 140, metal[n ? 2 : 3])
          span(0, n ? 268 : 1, 140, ink)
          if (!k) span(11, n, 29, metal[n ? 3 : 4])
        }
        for (const [y, h] of [
          [9, 6],
          [20, 9],
          [38, 24],
          [83, 6],
          [111, 5],
          [128, 12],
          [171, 25],
          [229, 12],
          [250, 12],
        ]) {
          vspan(1, y, h, metal[k ? 4 : 5])
          vspan(2, y + 3, h - 3, metal[k ? 2 : 3])
        }
        // Handled corners, with the bevel interrupted by the folded lug.
        for (const u of [0, 1])
          for (const v of [0, 1]) {
            let x = u ? 130 : 0,
              y = v ? 260 : 0
            if (!k) {
              glyph(
                x,
                y,
                [
                  '0555444430',
                  '054332220.',
                  '04311200..',
                  '0430110...',
                  '043010....',
                  '03210.....',
                  '0320......',
                  '0420......',
                  '030.......',
                  '00........',
                ],
                metal,
                !!u,
                !!v
              )
              gem(u ? 135 : 4, v ? 265 : 4, true)
            } else {
              glyph(
                x,
                y,
                [
                  '0444333320',
                  '053222210.',
                  '04200100..',
                  '032040....',
                  '032010....',
                  '0320......',
                  '0320......',
                  '0210......',
                  '020.......',
                  '00........',
                ],
                metal,
                !!u,
                !!v
              )
              glyph(u ? 132 : 1, v ? 262 : 1, [
                '..000..',
                '.05440.',
                '0532340',
                '0420330',
                '0322220',
                '.03220.',
                '..000..',
              ])
            }
          }
      }
      function divider(y) {
        span(4, y - 1, 134, ink)
        span(4, y, 134, metal[k ? 2 : 3])
        span(4, y + 1, 134, ink)
        if (!k) span(21, y, 32, metal[4])
        for (const rev of [false, true]) {
          let x = rev ? 121 : 2
          if (!k) {
            glyph(
              x,
              y - 3,
              [
                '...00000.........',
                '..04555420.......',
                '.045332224420....',
                '04322111233444430',
                '.032211112220....',
                '..03222210.......',
                '...00000.........',
              ],
              metal,
              rev
            )
            gem(rev ? 135 : 5, y, true)
          } else {
            glyph(
              x,
              y - 2,
              ['..00000.......', '.04433320.....', '05322111233320', '.03222110.....', '..00000.......'],
              metal,
              rev
            )
            pip(rev ? 135 : 5, y, metal)
          }
        }
      }
      function portrait(i, py) {
        const [rim, dark, light] = portraits.portraitColors(local.slug, Boolean(i)).map(color => parseInt(color.slice(1), 16))
        box(d, 9, py, 36, 36, ink, 2)
        box(d, 10, py + 1, 34, 34, k ? metal[2] : rim, 2)
        box(d, 11, py + 2, 32, 32, dark)
        // Quiet, flat backings behind the original 64 px headshots.
        for (let j = 0; j < 32; j++) {
          const spanW = j < 9 ? 4 : j < 13 ? 8 : j < 15 ? 13 : j < 22 ? 24 : 32
          span(11, py + 2 + j, spanW, light)
        }
        for (const r of [0, 1])
          for (const v of [0, 1]) {
            glyph(
              r ? 39 : 9,
              py + (v ? 30 : 0),
              ['.00000', '045432', '031...', '032...', '031...', '02....'],
              k ? metal : v ? reflected : metal,
              !!r,
              !!v
            )
          }
      }
      function meter(a, y) {
        const x = 49,
          w = 82,
          fill = Math.round(((w - 4) * a.damage) / a.threshold)
        box(d, x, y, w, 8, ink, 1)
        span(x + 2, y + 7, w - 4, 0x715064)
        box(d, x + 1, y + 1, w - 2, 5, 0x371e34)
        box(d, x + 2, y + 2, w - 4, 4, 0x4a273e)
        if (fill > 0) {
          box(d, x + 2, y + 2, fill, 4, 0xd54248)
          span(x + 2, y + 2, fill, 0xf67558)
          span(x + 2, y + 5, fill, 0x932842)
          if (fill > 3) span(x + 3, y + 2, Math.min(5, fill - 2), 0xffb378)
          vspan(x + fill + 1, y + 2, 3, 0xff955f)
        }
        for (let v of [false, true]) {
          if (!k) glyph(v ? x + w - 2 : x, y + 1, ['01', '02', '03', '03', '02', '01'], face, v)
          else glyph(v ? x + w - 2 : x, y + 1, ['01', '02', '02', '02', '01', '01'], face, v)
        }
      }
      function roles(i, y, a, text) {
        const c = i ? vermilion : turquoise
        const dark = i ? 0x3e2033 : 0x182d39,
          mid = i ? 0x612838 : 0x16434a
        box(d, 4, y, 134, 14, ink)
        box(d, 4, y + 1, 134, 12, dark)
        if (!k) {
          box(d, 4, y + 1, 57, 12, mid)
          for (let n = 0; n < 12; n++) span(61, y + 1 + n, 6 - Math.abs(6 - n), mid)
          span(5, y + 1, 55, c[2])
          span(5, y + 12, 55, c[1])
          vspan(5, y + 2, 10, c[3])
        } else {
          span(5, y + 1, 133, c[2])
          span(5, y + 12, 133, plum)
          vspan(5, y + 2, 10, c[3])
          vspan(136, y + 2, 10, c[3])
        }
        pip(14, y + 6, c, !!i)
        print(text, 20, y + 3, 48, { align: 'left', color: c[5] })
        if (a.owner) {
          print('Owner ' + a.pool + ' AP', 130, y + 3, 65, { align: 'right', color: mint })
          return
        }
        const ap = a.ap + ' AP'
        print(ap, 130, y + 3, 26, { align: 'right', color: mint })
        for (let m = 0; m < a.ap; m++) pip(130 - measure(ap, body, 1, 1) - 7 - m * 7, y + 6, turquoise)
      }
      return {
        span,
        vspan,
        glyph,
        gem,
        pip,
        print,
        rail,
        divider,
        portrait,
        meter,
        roles,
        metal,
      }
    }
    function commands(d, k) {
      const { print, gem, pip, metal, glyph, span, vspan } = brush(d, k)
      function button(x, y, w, h, text, main) {
        const rim = main ? metal : k ? face : [ink, ...local.edge]
        const hues = main
          ? k
            ? [0x143440, 0x1d5056, 0x266366, 0x45837b, 0x78b7a4]
            : local.primary
          : k
            ? [0x211931, 0x32253f, 0x443754, 0x564464, 0x856984]
            : local.secondary
        box(d, x, y + 1, w, h + 1, ink, 3)
        box(d, x, y, w, h, ink, 3)
        box(d, x + 1, y + 1, w - 2, h - 2, rim[2], 2)
        box(d, x + 1, y + 1, w - 2, h - 4, rim[main ? 4 : 3], 2)
        box(d, x + 2, y + 2, w - 4, h - 4, hues[0], 2)
        box(d, x + 3, y + 3, w - 6, h - 7, hues[2], 1)
        span(x + 4, y + 3, w - 8, hues[3])
        vspan(x + 3, y + 4, h - 10, hues[3])
        span(x + 4, y + h - 5, w - 8, hues[1])
        vspan(x + w - 4, y + 4, h - 9, hues[1])
        span(x + 4, y + 1, Math.floor(w * 0.27), rim[main ? 5 : 4])
        span(x + w - 15, y + 1, 10, rim[main ? 5 : 4])
        span(x + 5, y + 3, 8, hues[4])
        span(x + 4, y + 4, main ? 19 : 9, hues[3])
        span(x + w - 15, y + h - 6, 11, hues[1])
        span(x + 5, y + h - 6, 6, hues[1])
        if (k) {
          glyph(x + 3, y + h - 8, ['1..', '11.', '111'], hues)
          glyph(x + w - 7, y + 3, ['333', '233', '..3'], hues)
        }
        if (main && w >= 100 && measure(text,body)<=w-38) {
          for (let v of [false, true]) {
            if (k) pip(v ? x + w - 12 : x + 11, y + 11, metal, true)
            else gem(v ? x + w - 12 : x + 11, y + Math.floor(h/2), true)
            if (k) {
              glyph(
                v ? x + w - 21 : x + 13,
                y + 10,
                ['.2......', '0322211.', '.2......'],
                [ink, hues[1], hues[3], hues[4]],
                v
              )
            }
          }
        }
        for (const a of [false, true])
          for (const b of [false, true]) {
            const px = a ? x + w - 6 : x,
              py = b ? y + h - 6 : y
            if (!k)
              glyph(
                px,
                py,
                ['...000', '.04543', '.030..', '040...', '030...', '02....'],
                b ? rim.map((c, i) => rim[Math.max(0, i - 1)]) : rim,
                a,
                b
              )
          }
        const big = main && measure(text, title) <= w - (w >= 100 ? 38 : 10)
        print(text, x + Math.floor(w / 2), y + Math.floor((h - (big ? 9 : 7)) / 2), w - 8, { big })
      }
      return button
    }

  return {measure,body,title,leather,ink,gold:0xffd283,cream,mint,brush,commands,box,cut,dot,scale,paste,mix,at}
 }
 return style(local)
}


function blit(d,x,y){
 const img=context.createImageData(d.width,d.height)
 for(let i=0;i<d.p.length;i++){
  const pix=d.p[i]
  img.data[i*4]=pix>>>16&255;img.data[4*i+1]=pix>>>8&255
  img.data[4*i+2]=pix&255;img.data[4*i+3]=255
 }
 context.putImageData(img,0,0)
 c.drawImage(off,0,0,d.width,d.height,x,y,2*d.width,2*d.height)
}
