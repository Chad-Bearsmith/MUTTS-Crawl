// Self-contained review. Use the real combat view, leave the PWA entry,
// production assets, service worker and release bundles untouched.
import { build } from 'vite'
import { writeFileSync, mkdirSync } from 'node:fs'
const dir = '.artifacts/31f'
mkdirSync(dir, { recursive: true })
const bundle = await build({
  configFile: false,
  publicDir: false,
  base: '/',
  plugins: [
    {
      name: 'silent-review',
      enforce: 'pre',
      load(id) {
        if (id.endsWith('/src/sound.ts')) return 'export const unlock=()=>{},pulse=()=>{}'
      },
    },
  ],
  build: {
    write: false,
    assetsInlineLimit: 0,
    rollupOptions: { input: 'scripts/zone-study/review/main.tsx', output: { codeSplitting: false } },
  },
})
const chunks = bundle.output
const ext = (name) => name.split('.').at(-1)
const urls = new Map()
for (const a of chunks) {
  if (a.type !== 'asset' || ext(a.fileName) === 'css') continue
  const mime = { png: 'image/png', woff: 'font/woff', woff2: 'font/woff2' }[ext(a.fileName)]
  if (!mime) throw Error(a.fileName)
  urls.set(a.fileName, 'data:' + mime + ';base64,' + Buffer.from(a.source).toString('base64'))
}
const inline = (text) =>
  text
    .replaceAll('/assets/', 'assets/')
    .replace(/(?:\.\/)?assets\/[\w.-]+\.(?:woff2?|png)/g, (s) => urls.get(s.replace(/^\.\//, '')) ?? s)
const code = inline(chunks.find((a) => a.type === 'chunk').code).replaceAll('</script', '<\\/script')
const css = chunks
  .filter((a) => a.fileName.endsWith('.css'))
  .map((a) => inline(a.source.replaceAll('../assets/', 'assets/')))
  .join('\n')
writeFileSync(
  dir + '/review.html',
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>MUTTS Crawl · Environmental Zone markers · 31f</title><style>' +
    css +
    '</style><div id="root"></div><script type="module">' +
    code +
    '</script></html>'
)
console.log('Inline assets', urls.size, 'KB', Math.floor((code.length + css.length) / 1024))
