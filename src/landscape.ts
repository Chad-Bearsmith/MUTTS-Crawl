// Bellwater at sundown. Every layer is drawn once at its native pixel resolution.
export const W = 480,
  H = 192,
  feet = 143
export function landscape() {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d')!
  let rng = 176
  function rand(n: number) {
    rng = (Math.imul(1664525, rng) + 1013904223) >>> 0
    return Math.floor((rng / 4294967296) * n)
  }
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color
    c.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h))
  }
  function line(x: number, y: number, u: number, v: number, col: string, width = 1) {
    const n = Math.max(Math.abs(u - x), Math.abs(v - y), 1)
    for (let i = 0; i <= n; i++) rect(x + ((u - x) * i) / n, y + ((v - y) * i) / n, width, width, col)
  }
  function orb(x: number, y: number, r: number, col: string) {
    for (let j = -r; j <= r; j++) {
      const a = Math.round(Math.sqrt(r * r - j * j))
      rect(x - a, y + j, a * 2 + 1, 1, col)
    }
  }
  function glow(x: number, y: number, r: number, col: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, col)
    g.addColorStop(1, col.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  const sky = c.createLinearGradient(0, 0, 0, 117)
  ;['#28235b', '#584487', '#a060a0', '#e8859a', '#ffb587', '#ffdf93'].forEach((s, i) =>
    sky.addColorStop(i / 5, s)
  )
  c.fillStyle = sky
  c.fillRect(0, 0, W, 120)
  for (let i = 0; i < 170; i++) {
    const x = rand(W),
      y = rand(77)
    rect(x, y, 1, 1, '#ffe8ea95')
    if (i % 13 === 0) {
      rect(x - 1, y, 3, 1, '#ffd093')
      rect(x, y - 1, 1, 3, '#fffbd2')
    }
  }
  glow(252, 74, 90, '#ffbc76bd')
  orb(252, 74, 28, '#ffd9954c')
  orb(252, 74, 24, '#ffda9870')
  orb(252, 74, 21, '#fff3b2')
  for (let j = 0; j < 35; j++) {
    const x = rand(W),
      y = 27 + rand(66)
    const dark = y < 50 ? '#82508d' : '#ce6992'
    for (let i = 0; i < 7; i++) {
      const t = x + rand(48),
        w = rand(38) + 6,
        h = rand(7) + 1
      rect(t, y + 1, w, 1, '#ffb58d')
      for (let k = 0; k < h; k++)
        rect(t + k * 3, y - k, w - k * 4 > 0 ? w - k * 4 : 1, 1, dark + (k < 2 ? '99' : '78'))
    }
  }
  for (let j = 0; j < 65; j++) rect(rand(W), 62 + rand(38), rand(42) + 1, 1, '#ffbb9377')
  for (const [x, y] of [
    [211, 69],
    [202, 65],
    [217, 63],
    [285, 74],
    [292, 72],
  ]) {
    line(x - 3, y - 1, x, y + 1, '#6e416b')
    line(x, y + 1, x + 2, y - 1, '#6e416b')
  }
  // Layered ridges, receding towards the gap between the hills
  for (let layer = 0; layer < 3; layer++) {
    let drift = 0
    for (let x = 0; x < W; x++) {
      drift = drift * 0.948 + (rand(3) - 1) * 0.91
      const y =
        87 +
        layer * 12 -
        Math.abs(240 - x) * 0.18 +
        Math.sin(x * 0.05 + layer * 2) * 7 +
        Math.sin(x * 0.12 + layer * 4) * 2 +
        drift
      const col = ['#9d5986', '#68467b', '#413566'][layer]
      rect(x, y, 1, 122 - y, col)
      if (rand(4) === 0) rect(x, y, 1, rand(8), ['#be6892', '#7f5082', '#574076'][layer])
    }
  }
  function pine(x: number, y: number, h: number, col: string) {
    rect(x, y - h, 1, h, col)
    for (let i = 1; i < h * 0.87; i++) {
      const d = Math.floor(i * 0.21) + (rand(3) - 1)
      if (i % 5 === 0) continue
      rect(x - d, y - h + i, 2 * d + 1, 2, col)
    }
  }
  function tower(x: number, base: number, w: number, h: number, flag = false) {
    const y = base - h,
      r = Math.floor(w / 2)
    rect(x - r, y, w, h, '#312956')
    rect(x + r - 3, y, 3, h, '#67406d')
    rect(x - r - 1, y + 2, w + 2, 2, '#211f49')
    for (let j = y + 6; j < base - 2; j += 7)
      for (let k = x - r + 2; k < x + r - 1; k += 4) {
        rect(k, j, 2, 4, '#19183e')
        if (rand(3)) rect(k, j, 1, 3, '#ffb568')
      }
    for (let k = 0; k < r * 3; k++) {
      const d = Math.floor((r + 2) * Math.pow(1 - k / (r * 3), 1.4))
      rect(x - d, y - k, 2 * d + 1, 1, '#28214e')
      rect(x + d, y - k, 1, 1, '#e18189')
    }
    rect(x, y - r * 3 - 6, 1, 7, '#272046')
    if (flag) {
      rect(x + 1, y - r * 3 - 5, 6, 3, '#d34464')
      rect(x + 5, y - r * 3 - 4, 5, 2, '#ff775e')
    }
  }
  for (let i = 0; i < 80; i++) {
    const x = rand(W),
      y = 113 - Math.floor(Math.abs(x - 240) * 0.1) + rand(6)
    pine(x, y, 7 + rand(14), '#44305e')
  }
  // Bell tower, slate roofs and lamps in the village
  tower(127, 104, 10, 35)
  tower(154, 104, 12, 42, true)
  tower(140, 106, 15, 32)
  tower(166, 108, 7, 26)
  tower(332, 108, 7, 23)
  tower(355, 103, 11, 32, true)
  tower(367, 105, 8, 26)
  for (let i = 0; i < 56; i++) {
    const x = rand(232) + 120
    if (Math.abs(x - 240) < 45) continue
    const y = 111 - Math.floor(Math.abs(x - 240) * 0.08) + rand(8)
    tower(x, y, 6 + rand(6), 4 + rand(6))
  }
  for (let x = 0; x < W; x++) {
    const h = Math.floor(Math.abs(x - 240) * 0.102) + rand(4)
    rect(x, 117 - h, 1, h + 2, '#29274d')
    if (x < 100 || x > 378) pine(x, 115 - h, rand(49) + 8, '#252449')
    if (rand(7) === 3) rect(x, 115 - h, 1, 1, '#ffaa61')
  }
  rect(0, 116, W, 29, '#614476')
  for (let i = 0; i < 580; i++) {
    const x = rand(W),
      y = 116 + rand(21)
    rect(
      x,
      y,
      1 + rand(13),
      1,
      Math.abs(x - 252) < 12 + rand(32)
        ? ['#ffac74', '#ffdf99', '#ff8380'][rand(3)]
        : ['#b36188', '#453968', '#926099'][rand(3)]
    )
  }
  function leaves(x: number, y: number, r: number, colors: string[]) {
    for (let i = 0; i < 44; i++) {
      const a = rand(628) / 100,
        d = rand(r)
      const u = x + Math.cos(a) * d,
        v = y + Math.sin(a) * d * 0.69
      const col = colors[rand(colors.length)]
      rect(u, v, rand(7) + 2, rand(4) + 1, col)
      rect(u - 2, v + 1, 3, 1, col)
    }
  }
  const cool = ['#171c38', '#19314b', '#204c5e', '#286773']
  for (let side = 0; side < 2; side++) {
    c.save()
    if (side) {
      c.translate(W, 0)
      c.scale(-1, 1)
    }
    const bark = '#18172f'
    for (let j = 0; j < 5; j++) {
      const x = 12 + rand(29)
      line(x, 140, x - 7, 68, bark, 9)
      line(x - 6, 72, 0, 39, bark, 6)
      line(x, 86, 49, 54, bark, 4)
      line(46, 60, 87, 48, bark, 2)
    }
    for (let i = 0; i < 38; i++) {
      const x = rand(128)
      leaves(x, rand(39) + (125 - x) * 0.19, 15, ['#311c42', '#4c2048', '#762959', '#953361'])
    }
    for (let i = 0; i < 31; i++) {
      const x = rand(112)
      leaves(x, 41 + (113 - x) * 0.24 + rand(12), 10, ['#742955', '#b53b67', '#e15773', '#ff8782'])
    }
    for (let x = 0; x < 145; x += 4) {
      pine(x, 128, rand(32) + 5, '#192142')
      leaves(x, 122 + rand(8), 12, cool)
    }
    // Black iron posts with hanging candle lanterns
    const post = 47
    rect(post - 2, 85, 5, 53, bark)
    rect(post - 3, 87, 1, 43, '#865065')
    rect(post - 6, 82, 30, 3, bark)
    line(post, 96, post + 12, 85, bark, 2)
    rect(post - 1, 78, 3, 5, bark)
    rect(post + 18, 84, 1, 8, bark)
    const lx = post + 18
    glow(lx, 100, 23, '#ff9b4399')
    rect(lx - 5, 93, 11, 13, bark)
    rect(lx - 7, 93, 15, 2, bark)
    rect(lx - 3, 91, 7, 3, bark)
    rect(lx - 3, 95, 7, 9, '#ff8a39')
    rect(lx - 2, 96, 5, 6, '#ffdf69')
    rect(lx - 1, 96, 3, 4, '#fffac1')
    rect(lx - 2, 106, 5, 2, bark)
    glow(lx, 100, 10, '#ffaa5533')
    c.restore()
  }
  // Arched causeway
  rect(0, 132, W, 60, '#17192e')
  for (let i = 0; i < 5; i++) {
    const x = i * 96 + 48
    orb(x, 195, 36, '#393455')
    orb(x, 195, 33, '#151631')
    for (let j = -32; j < 33; j += 4) rect(x + j, 196 - Math.sqrt(34 ** 2 - j * j), 2, 2, '#5a4864')
  }
  for (let i = 0; i < 3; i++) {
    const y = 132 + i * 5
    for (let x = -i * 7; x < W;) {
      const w = 14 + rand(19)
      rect(x, y, w - 1, 4, ['#726278', '#887186', '#645875', '#a67d84'][rand(4)])
      rect(x, y, w - 1, 1, '#cb938599')
      rect(x + 2, y + 2, rand(9) + 1, 1, '#49395677')
      x += w
    }
  }
  rect(0, 146, W, 1, '#f5aa83')
  for (let i = 0; i < 38; i++) {
    const x = i * 14
    rect(x, 147, 13, 5, '#443452')
    rect(x, 147, 13, 1, '#72526a')
    if (rand(3)) rect(x + 1, 149, 9, 2, '#2a253c')
  }
  for (let i = 0; i <= 5; i++) {
    const x = 96 * i
    rect(x - 1, 132, 2, 18, '#40314c')
    rect(x - 1, 133, 2, 3, '#f9bf70')
    rect(x - 1, 144, 2, 5, '#f9bf70')
    for (let j = 0; j < 6; j++) rect(x + rand(16) - 8, 148, 1 + rand(4), rand(17) + 2, cool[rand(3)])
  }
  for (let i = 0; i < 145; i++) {
    const x = rand(W),
      y = 179 + rand(17) - Math.max(0, 27 - Math.min(x, W - x) * 0.42)
    leaves(x, y, 10, cool)
    if (rand(3) === 0) rect(x, y - 4, 2, 2, '#e47082')
  }
  for (let i = 0; i < 92; i++) rect(rand(W), 135 + rand(11), 2, 1, rand(2) ? '#e88c80' : '#493b63')
  return canvas
}
