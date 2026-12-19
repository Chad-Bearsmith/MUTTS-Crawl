// Package only the reviewed screens and their unaltered native canvas captures.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const { PNG } = require('pngjs')
const root = path.join(__dirname, 'out')
const read = (file) => fs.readFileSync(path.join(root, file))
const put = (file, contents) => fs.writeFileSync(path.join(root, file), contents)
const report = require('./report.json'),
  devices = require('./devices.json')
for (const rows of [report.errors, report.bad, report.small, devices.issues, devices.errorLog])
  assert.deepEqual(rows, [])
const frames = new Map()
for (const file of fs.readdirSync(path.join(root, 'Frames')).sort()) {
  assert.ok(file.endsWith('.png'))
  const image = PNG.sync.read(read('Frames/' + file))
  assert.equal(image.width, 960)
  assert.equal(image.height, 540)
  for (let i = 3; i < image.data.length; i += 4) assert.equal(image.data[i], 255)
  frames.set(file.slice(0, -4), image)
}
function plate(file, keys, cols, height = 540, scale = 1) {
  const width = 280,
    gap = 8,
    w = width * scale,
    h = height * scale
  const plate = new PNG({
    width: (w + gap) * cols + gap,
    height: (h + gap) * Math.ceil(keys.length / cols) + gap,
  })
  plate.data.fill(Buffer.from([18, 14, 30, 255]))
  function pixels(dest, verify) {
    keys.forEach((k, i) => {
      const { src, top } = typeof k === 'string' ? { src: frames.get(k), top: 0 } : k
      const x = gap + (i % cols) * (w + gap),
        y = gap + Math.floor(i / cols) * (h + gap)
      for (let row = 0; row < h; row++)
        for (let col = 0; col < w; col++) {
          const from = 4 * ((top + Math.floor(row / scale)) * src.width + 680 + Math.floor(col / scale))
          const to = 4 * ((y + row) * dest.width + x + col)
          const reference = src.data.readUInt32BE(from)
          if (verify) assert.equal(dest.data.readUInt32BE(to), reference)
          else dest.data.writeUInt32BE(reference, to)
        }
    })
  }
  pixels(plate, false)
  put(file, PNG.sync.write(plate))
  pixels(PNG.sync.read(read(file)), true)
}
plate('Panels.png', ['Travel', 'Flooded-Belfry-Explore', 'Sunken-Kiln-Wounded-and-At-Risk', 'Combat'], 4)
plate(
  'Details-2x.png',
  ['Begin', 'Flooded-Belfry-Explore', 'Sunken-Kiln-Wounded-and-At-Risk', 'Flooded-Belfry-Five-Digit-Wealth'],
  2,
  164,
  2
)
plate('Lists.png', ['Rest', 'Sell', 'Flooded-Belfry-Seven-Members', 'Sunken-Kiln-Six-Targets'], 4)
const comparison = []
for (const [id, top] of [
  ['Travel', 110],
  ['Flooded-Belfry-Explore', 110],
  ['Sunken-Kiln-Wounded-and-At-Risk', 110],
  ['Combat', 110],
  ['Combat', 214],
]) {
  const before = PNG.sync.read(fs.readFileSync(path.join(__dirname, '../ui-v1/out/Frames', id + '.png')))
  comparison.push({ src: before, top }, { src: frames.get(id), top })
}
plate('Alignment.png', comparison, 2, 62, 2)
plate('Services.png', ['Rest', 'Sell', 'Fusion-Primary', 'Flaws'], 4, 154, 1)
plate(
  'Cards.png',
  [
    'Begin',
    'Town',
    'Seven',
    'Defeated',
    'Travel',
    'Flooded-Belfry-Explore',
    'Sunken-Kiln-Wounded-and-At-Risk',
    'Combat',
  ],
  4,
  164,
  1
)
const studies = [
  [
    'Flooded-Belfry',
    'Flooded Belfry',
    'Flooded-Belfry-Explore',
    'Check the status strip. Select Five Digit Wealth or Seven Members in the scene list.',
  ],
  [
    'Sunken-Kiln',
    'Sunken Kiln',
    'Sunken-Kiln-Wounded-and-At-Risk',
    'Try Wounded and At Risk, Seven Activities, Six Targets and Large Party Summary.',
  ],
  [
    'Town',
    'Town, Rest and Market',
    'Party',
    'Select the fourth member. Switch to Seven Members, turn the Party page and try Rest or Sell.',
  ],
  [
    'Windmill-Hills',
    'Windmill Hills',
    'Travel',
    'Walk with the arrows or WASD. Press Space to interact. Open Party to inspect Skills and Equipment.',
  ],
  [
    'Journey',
    'Journey and Saves',
    'Gallery',
    'Choose New Journey. Page nine shows the eight additions. Try a long name and inspect the Tags of a rolled Skill.',
  ],
  [
    'Combat',
    'Combat',
    'react',
    'Test a crowded Combat Zone, select a target, open the Battle Log or respond to a Reaction.',
  ],
  [
    'Crossings',
    'Battlefield Comparison',
    'Crossing',
    'Compare the seven palettes and formations using the toolbar. This viewer shows stills.',
  ],
  ['Fusion', 'Fusion', 'Fusion', 'Switch towns, try the keyboard on entry and browse the secondary Skills.'],
  ['Flaws', 'Personal Flaws', 'Flaws', 'Check shortfalls and the player portrait in each town.'],
  [
    'Progression',
    'Progression and Rewards',
    'Progression',
    'Step through Training, Improvement, Evolution and Reward examples.',
  ],
]
assert.deepEqual(studies.map((r) => r[0]).sort(), Object.keys(report.states).sort())
const items = studies
  .map(
    ([slug, title, frame, note]) =>
      `<a class="study" href="${slug}.html"><img width="960" height="540" loading="lazy" src="Frames/${frame}.png" alt=""><span><strong>${title} ↗</strong>${note}</span></a>`
  )
  .join('\n')
const names = {
  list: 'Target List',
  react: 'Reaction',
  skillExample: 'Skill Details',
  logExample: 'Battle Log',
  Seven: 'Seven Members',
  Begin: 'Begin Journey',
  Crossing: 'Eight in One Zone',
}
const gallery = [...frames.keys()]
  .map((id) => `<a href="Frames/${id}.png">${names[id] || id.replaceAll('-', ' ')}</a>`)
  .join('\n')
put(
  'index.html',
  `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>MUTTS Crawl · Interface Review 02</title>
<style>
*{box-sizing:border-box}body{background:#120f1e;color:#efe7d4;margin:0;font:16px/1.5 system-ui,sans-serif}
main{max-width:1080px;padding:24px 20px 60px;margin:auto}h1,h2{font-family:Georgia,serif;color:#ffdfa1;line-height:1.15}h1{margin:8px 0 0;font-size:clamp(2rem,5vw,3rem)}h2{margin-top:2em}
p{max-width:75ch}small{color:#86dfd3;letter-spacing:.15em;font-weight:bold}a{color:#a6efe4;text-underline-offset:4px}
a:focus-visible{outline:3px solid #ffdf97;outline-offset:3px}a:hover{color:white;border-color:#ffdf97}
.grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(100%,390px),1fr))}
.study{background:#251e33;color:#e7dfd5;border:1px solid #564664;text-decoration:none}
.study span{display:block;padding:12px 16px 18px}.study strong{display:block;color:#ffdfa1;margin:0 0 4px;font-size:1.15rem}
img{display:block;width:100%;height:auto;image-rendering:pixelated}nav{display:flex;gap:8px 24px;flex-wrap:wrap}
.gallery{columns:270px}.gallery a{display:block;margin-bottom:8px;break-inside:avoid}
</style>
<main><small>MUTTS CRAWL &nbsp; / &nbsp; REVIEW 02</small><h1>Interface Studies</h1>
<p>Open any study in landscape. Each runs independently and uses sample data. Use browser Back to return. On an exact fit, scroll below the game frame for study controls.</p>
<p>Compare the status rows at 2×. The left column shows the earlier mock-ups and the right column shows the corrected panels.</p>
<nav><a href="Alignment.png">Before and After</a><a href="Cards.png">Player Cards</a><a href="Services.png">Service Headers</a><a href="Panels.png">Side Panels</a><a href="Details-2x.png">Status Details at 2×</a><a href="Lists.png">Crowded Lists</a><a href="#captures">All ${frames.size} Captures</a></nav>
<h2>Choose a Study</h2><section class="grid">${items}</section>
<h2 id="captures">Native Frames</h2><p>Each capture is 960 × 540 pixels. The larger parties and extended lists test layout only. Compact labels shorten long names, and large balances retain every digit with W for Wealth.</p>
<section class="gallery">${gallery}</section></main></html>\n`
)
put(
  'Review-Notes.txt',
  `MUTTS Crawl · UI Review 02

Extract the complete folder and open index.html in a browser. Each study can also be opened on its own. The ten examples are separate mock-ups. They do not update the game or carry progress between files.

Use a landscape screen with room for 960 × 540 physical pixels. Check the status strip, the fourth Party member, Rest and Recovery with a larger party, crowded targeting and keyboard input before the first click. For large totals, W stands for Wealth. The extended examples exercise layout without changing the rules.

The Frames folder contains ${frames.size} full-size PNGs. Panels.png, Services.png, Cards.png and Lists.png show native crops. Details-2x.png and Alignment.png double each source pixel. In Alignment.png the earlier version is on the left and the corrected version is on the right.

Offline Chromium checks covered ${report.count} screen samples, ${report.checked} control rectangles and ${devices.sizes.length} viewport checks. The mobile profiles are emulated. Local file opening and real device behavior need independent confirmation.
`
)
for (const [, file] of read('index.html')
  .toString()
  .matchAll(/(?:href|src)="([^"#]+)"/g)) {
  assert.ok(fs.statSync(path.join(root, file)).isFile(), file)
}
const exportsList = [
  ...studies.map((s) => s[0] + '.html'),
  ...[...frames.keys()].map((f) => 'Frames/' + f + '.png'),
  'index.html',
  'Panels.png',
  'Details-2x.png',
  'Lists.png',
  'Alignment.png',
  'Cards.png',
  'Services.png',
  'Review-Notes.txt',
].sort()
const sums = exportsList
  .map((file) => crypto.createHash('sha256').update(read(file)).digest('hex') + '  ' + file + '\n')
  .join('')
put('SHA256SUMS', sums)
fs.writeFileSync(path.join(__dirname, 'SHA256SUMS'), sums)
console.log(
  'Verified',
  frames.size,
  'native captures, six crop comparisons and all review links.',
  exportsList.length,
  'files hashed.'
)
