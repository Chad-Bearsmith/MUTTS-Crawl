// Package a self-contained movement review. Vite handles module resolution,
// approved artwork and worker compilation exactly as for the review build.
import { build } from 'vite'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
const out = await build({
  base: '/',
  publicDir: false,
  logLevel: 'error',
  plugins: [
    {
      name: 'field-masters',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/exploration/masters.ts')) return
        // No other model can be the player in this sample. Keep the original
        // file references for the player's stance and every possible opponent.
        return (
          code.slice(0, code.indexOf("  'design-02':")) +
          code.slice(code.indexOf('  C01:'), code.indexOf('export const belfryFiles')) +
          'export const belfryFiles={}, kilnFiles={}\n' +
          code.slice(code.indexOf('export const hillsFiles'))
        )
      },
    },
  ],
  build: { write: false, assetsInlineLimit: 0, rollupOptions: { input: 'scripts/review29/field.mjs' } },
})
const items = out.output
const entry = items.find((f) => f.type === 'chunk' && f.isEntry)
let code = entry.code
for (const f of items)
  if (f.type === 'asset') {
    const tag = '/' + f.fileName
    if (!code.includes(tag)) continue
    const mime = f.fileName.endsWith('.js') ? 'text/javascript' : 'image/png'
    const data = 'data:' + mime + ';base64,' + Buffer.from(f.source).toString('base64')
    code = code.replaceAll(tag, data)
  }
assert(!code.includes('/assets/'))
const sources = readFileSync('SOURCES.md', 'utf8').replaceAll('--', '—')
const packed = gzipSync(code, { level: 9 }).toString('base64')
const page = `<!doctype html><html lang="en"><!--\n${sources}\n--><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MUTTS Crawl · Overworld field study 29b</title>
<style>body{margin:0;background:#151320;color:#ffefd1;overflow:hidden;touch-action:none}canvas{position:absolute;image-rendering:pixelated}p{font:18px system-ui;text-align:center;margin:35vh 10vw}</style></head>
<body><p>Use a landscape window with at least 960 × 540 physical pixels.</p>
<canvas width="960" height="540" aria-label="Walk with arrows, WASD or a tap. M opens the world map."></canvas>
<script type="module">
const bytes=Uint8Array.from(atob('${packed}'),c=>c.charCodeAt(0))
const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
const src=await new Response(stream).text()
await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})))
</script></body></html>`
if (!process.argv[2]) mkdirSync('dist-review29', { recursive: true })
writeFileSync(process.argv[2] ?? 'dist-review29/field.html', page)
console.log(page.length, 'bytes')
