// Keep the submitted v1 exports intact. Change only the review renderers.
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const dir = path.join(__dirname, 'out')
const previous = path.join(__dirname, '../ui-v1')
const read = (name) => fs.readFileSync(name, 'utf8')
const statuses = read(path.join(__dirname, 'status.js'))
fs.mkdirSync(dir, { recursive: true })

function update(input, pairs) {
  for (const [from, to] of pairs) {
    if (!(typeof from === 'string' ? input.includes(from) : from.test(input))) throw Error('Missing ' + from)
    input = typeof from === 'string' ? input.replaceAll(from, to) : input.replace(from, to)
  }
  return input
}

for (const entry of read(path.join(previous, 'SHA256SUMS')).trim().split('\n')) {
  const [hash, file] = entry.split('  ')
  if (!file.endsWith('.html') || file === 'index.html') continue
  const content = read(path.join(previous, 'out', file))
  if (crypto.createHash('sha256').update(content).digest('hex') !== hash) throw Error('Unverified ' + file)
  const game = file === 'Combat.html' || file === 'Crossings.html'
  const travel = file === 'Windmill-Hills.html'
  const dungeon = /Belfry|Kiln/.test(file)
  let s = update(content, [
    [
      / function band\(r,text,measure,[\s\S]*?return \{short,slice,touch,balance,band\}/,
      statuses + '\nreturn {short,slice,touch,balance,band,stripRows,stripBox,panelLining}',
    ],
    ['UI Review ·', 'UI Review 02 ·'],
  ]).replaceAll('UI v1', 'UI v2')
  if (game || travel || dungeon) {
    s = update(
      s,
      game
        ? [
            [
              'const d = cut(ui.leather, 0, 0, 140, 270)',
              'const d = layout.panelLining(cut(ui.leather, 0, 0, 140, 270))',
            ],
          ]
        : [['d=cut(leather,0,0,140,270)', 'd=layout.panelLining(cut(leather,0,0,140,270))']]
    )
  }
  if (travel || dungeon) s = explore(s, travel)
  if (game) s = fight(s)
  if (file === 'Journey.html')
    s = update(s, [
      [
        /    r\(696,bar,248,28,D,3\)[\s\S]*?bar\+6,M,false,1\)/,
        "    layout.band(r,text,measure,bar,{action:choice?'Acting':'Deploy'},choice?.ap??0,M,M,null,'#182d39')",
      ],
    ])
  if (/Town|Flaws|Fusion|Progression/.test(file) || travel || dungeon) s = town(s)
  if (s.includes('const long = measure(label) > 164')) s = identity(s)
  fs.writeFileSync(path.join(dir, file), s)
}

// Wrap the name inside the existing card, keeping the portrait and strip fixed.
function identity(s) {
  return update(s, [
    ['const long = measure(label) > 164', 'const long = measure(label) > 160'],
    ['const dy = long ? 16 : 0', 'const dy = 0'],
    ['measure(label.slice(0, n)) > 164', 'measure(label.slice(0, n)) > 160'],
    ['measure(label.slice(word + 1)) <= 164', 'measure(label.slice(word + 1)) <= 160'],
    ['780, 58, W, false, 0, 2, 164', '780, 56, W, false, 0, 2, 160'],
    ['780, 76, W, false, 0, 2, 164', '780, 72, W, false, 0, 2, 160'],
    ["0, 2, 164, '#160e20'", "0, 2, 160, '#160e20'"],
    ['my = 84 + dy', 'my = long ? 90 : 84'],
    ['860, 106 + dy', '860, long ? 108 : 106'],
  ]).replaceAll('const dy = measure(label) > 164 ? 16 : 0', 'const dy = 0')
}
function explore(s, travel) {
  s = update(s, [
    [
      /  box\(d,8,64,124,14,ink,2\)[\s\S]*?129,53,'right'\)/,
      `  layout.stripRows(64,
    (x,y,width,height,color)=>box(d,x,y,width,height,color),
    (s,x,y,col,side,max)=>txt(s,y,col,false,x,max,side?'right':'left'),
    cond,layout.balance(w.wealth,t=>measure(t,body),52),ink,scheme.backing[0],
    w.defeated?0x773241:w.damage?0x643547:scheme.primary[1],
    portraits.statusColors[inkState],portraits.statusColors.wealth)`,
    ],
    [
      'box(d,8,y,124,15,ink);box(d,9,y+1,122,13,0x152938)',
      'box(d,8,y,124,14,ink);box(d,9,y+1,122,12,0x152938)',
    ],
    ['txt(label,y+4,color)', 'txt(label,y+3,color,false,70,116)'],
    // Leave two rows for each button's shadow inside its touch rectangle.
    [',168,' + (travel ? 'queue.length' : 'inspect'), ',166,' + (travel ? 'queue.length' : 'inspect')],
    [
      'button(x,y,width,height,clean(label),active)',
      'button(x,y,width,y===166&&height===24?22:height,clean(label),active)',
    ],
    ['83+24*u,y=216+24*v', '84+24*u,y=214+24*v'],
    ["button(x,y,24,24,'',false)", "button(x,y,24,22,'',false)"],
    ['y+6+s+(v===1', 'y+5+s+(v===1'],
    ['(83,216,24,24', '(84,214,24,22'],
    ["'Stop',83,216", "'Stop',84,214"],
    ['box(d,91,224', 'box(d,92,221'],
    ['8,194,48,17', '8,190,48,19'],
    ["'At Risk',194", "'At Risk',191"],
    ['String(w.atRisk),202', 'String(w.atRisk),200'],
    ['w.atRisk?212:194', 'w.atRisk?210:190'],
    ['w.atRisk?238:229', 'w.atRisk?236:227'],
    ['false,8,47,w.atRisk', 'false,8,48,w.atRisk'],
  ])
  if (travel)
    return update(s, [
      ['box(d,7,83,128,84,ink,3)', 'box(d,8,82,124,82,ink,3)'],
      ['box(d,8,84,126,82,metal[3],2)', 'box(d,9,83,122,80,metal[3],2)'],
      ['box(d,9,85,124,80,ink,2)', 'box(d,10,84,120,78,ink,1)'],
      ['a=u*2+11,b=v*2+87', 'a=u*2+10,b=v*2+85'],
      ['11+2*X(id),87+2*Y(id)', '10+2*X(id),85+2*Y(id)'],
      ['baseX=11+2*(a.pos%80),baseY=87', 'baseX=10+2*(a.pos%80),baseY=85'],
      ['px=11+2*X(w.pos),py=87', 'px=10+2*X(w.pos),py=85'],
      ['[9,132])for(const v of [85,164])', '[10,129])for(const v of [85,160])'],
      ["'Open Route Map',7,83,128,84", "'Open Route Map',8,82,124,82"],
    ])
  return update(s, [
    ['box(d,9,y,122,16,well,1)', 'box(d,8,y,124,14,ink);box(d,9,y+1,122,12,well)'],
    ['txt(text,y+4,color)', 'txt(text,y+3,color,false,70,116)'],
    ['box(d,7,y,126,82,ink,3)', 'box(d,8,y,124,82,ink,3)'],
    ['box(d,8,y+1,124,80,metal[3],2)', 'box(d,9,y+1,122,80,metal[3],2)'],
    ['box(d,9,y+2,122,78,ink,2)', 'box(d,10,y+2,120,78,ink,2)'],
    ['box(d,10,y+3,120,76,scheme.backing[0],1)', 'box(d,11,y+3,118,76,scheme.backing[0],1)'],
    ["hit('Map',7,82,126,82", "hit('Map',8,82,124,82"],
    ['10,120,26)', '8,124,26)'],
  ])
}

function town(s) {
  // One 76 px service row. Portrait origin stays at x=702, the text at x=784.
  s = s
    .replaceAll('player.stance, 63, theme', 'player.stance, 64, theme')
    .replaceAll(',61,248,76,', ',62,248,76,')
    .replaceAll('r(x,61,w,76,slot,4)', 'r(x,62,w,76,slot,4)')
    .replaceAll('783,75,W', '784,74,W')
    .replaceAll('783,109,statusInk', '784,108,statusInk')
    .replaceAll('r(696,64,248,76,DUST,5)', 'r(696,62,248,76,DUST,4)')
    .replaceAll("art['Portrait-08'],66", "art['Portrait-08'],64")
    .replaceAll('text(context,784,77', 'text(context,784,74')
    .replaceAll('text(sub,784,109', 'text(sub,784,108')
    .replaceAll(',783,y+', ',784,y+')
    .replaceAll('text(u.name,783,', 'text(u.name,784,')
    .replaceAll("r(696,y,248,74,tone('#362c46','#293e37'),5)", "r(696,y,248,76,tone('#362c46','#293e37'),4)")
    .replaceAll('playerCard(c,698,y+1,tone', 'playerCard(c,698,y+2,tone')
    .replaceAll(
      'portraits.drawCompactPortrait(c,art.heads,y+1,tone',
      'portraits.drawCompactPortrait(c,art.heads,y+2,tone'
    )
    .replaceAll('y=(solo?128:64)+(n-pg.start)*78', 'y=(solo?128:62)+(n-pg.start)*80')
    .replaceAll('btn(x,465,w,58,', 'btn(x,466,w,58,')
    .replaceAll('btn(x,461,w,62,', 'btn(x,462,w,62,')
    .replaceAll('key,y=463,on=true', 'key,y=464,on=true')
    .replaceAll(',463,false)', ',464,false)')
    .replaceAll(
      'text(t,702,y,S,false,0,2,157);text(v,938,y,col,false,1,2,80)',
      'text(t,704,y,S,false,0,2,150);text(v,936,y,col,false,1,2,80)'
    )
    .replaceAll(
      'text(t,702,y,S,false,0,2,152);text(v,938,y,col,false,1,2,80)',
      'text(t,704,y,S,false,0,2,150);text(v,936,y,col,false,1,2,80)'
    )
    .replaceAll(
      'text(t,706,y,W);text(String(v),930,y,col,false,1)',
      'text(t,704,y,W);text(String(v),936,y,col,false,1)'
    )
    .replaceAll("btn(x,465,w,58,label,'back')", "btn(x,466,w,58,label,'back')")
  return s
}

function fight(s) {
  return update(s, [
    // The large divider jewel extends four rows above its center.
    ['divider(130)', 'divider(134)'],
    ['divider(135)', 'divider(138)'],
    ['divider(79)', 'divider(82)'],
    ['for (let y = 82; y < 131; y++)', 'for (let y = 84; y < 131; y++)'],
    [
      'for (let x = 5; x < 137; x++) dot(d, x, y, at(ui.leather, x,',
      'for (let x = 8; x < 132; x++) dot(d, x, y, at(ui.leather, x+1,',
    ],
    ['box(d, 8, y, 124, 14, ink)', 'const edge=layout.stripBox;box(d,edge.left,y,edge.width,edge.height,ink)'],
    ['pip(15, y + 6, c, !!i)', 'pip(edge.label+3, y + 6, c, !!i)'],
    ['print(text, 21, y + 3, 48', 'print(text, edge.label+9, y + edge.baseline, 48'],
    ['130, y + 3, 65', 'edge.value, y + edge.baseline, 65'],
    ['130, y + 3, 26', 'edge.value, y + edge.baseline, 26'],
    ['pip(130 - measure(ap', 'pip(edge.value - measure(ap'],
    ['box(d, 8, y, 124, 15, ink)', 'box(d, 8, y, 124, 14, ink)'],
    ['box(d, 9, y + 1, 122, 13, 0x291b30)', 'box(d, 9, y + 1, 122, 12, 0x291b30)'],
    ['center(text, y + 4, color)', 'center(text, y + 3, color)'],
    ['print(text, 71, y, 122', 'print(text, 70, y, 122'],
    ['sample.fire.name, 71', 'sample.fire.name, 70'],
    ['sample.fire.total, 71', 'sample.fire.total, 70'],
    ['10, 164, 122, 1', '9, 164, 122, 1'],
    ['10, 207, 122, 1', '9, 207, 122, 1'],
    ['r ? 132 : 9', 'r ? 131 : 8'],
    ['box(d, 8, 168, 125, 1', 'box(d, 8, 168, 124, 1'],
    ['action(71, 3, 64', 'action(71, 3, 61'],
    ['action(9, 207, 36', 'action(8, 207, 36'],
    ['action(9, 237, 51', 'action(8, 237, 52'],
    ['action(9, 237, 123', 'action(8, 237, 124'],
    ['action(9, 239, 123', 'action(8, 239, 124'],
    ['action(9, 239, 59', 'action(8, 239, 60'],
    ['action(9, 238, 59', 'action(8, 238, 60'],
    [/action\(9, (\d+), 124/g, 'action(8, $1, 124'],
    [/action\(\s+9,\s+211,\s+124,/, 'action(8, 211, 124,'],
    ['x = 9 + i * 63', 'x = 8 + i * 63'],
    ['[19, 122]', '[19, 120]'],
    ['box(d, 6, y, 130, 40', 'box(d, 8, y, 124, 39'],
    ['box(d, 7, y + 1, 128, 38', 'box(d, 8, y + 1, 124, 38'],
    ['box(d, 8, y + 2, 126, 36', 'box(d, 9, y + 2, 122, 36'],
    ['box(d, 10, y + 3, 122, 13', 'box(d, 10, y + 3, 120, 13'],
    ['span(11, y, 119, site.inset)', 'span(11, y, 118, site.inset)'],
    // Keep the three visible pointer columns in the gutter and clear of the trim.
    [
      /glyph\(\s+3,\s+y \+ 16,\s+\['00\.\.\.\.'[^\]]+\],\s+metal\s+\)/,
      "glyph(4,y+16,['0..','50.','650','665','650','50.','0..'],metal)",
    ],
    ['6, y, 128, 39)', '8, y, 124, 39)'],
    ["'Change Target', 6, 79, 130, 50", "'Change Target', 8, 79, 124, 50"],
  ])
}
