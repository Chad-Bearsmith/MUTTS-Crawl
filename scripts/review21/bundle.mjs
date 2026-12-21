import { build } from 'vite'
import { resolve } from 'node:path'
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { modelOf } from '../../src/encounters/cast.ts'
import { figures, hillsFiles, belfryFiles, kilnFiles } from '../../src/exploration/masters.ts'
const [task = 'preview', folder = '../scratch/review21'] = process.argv.slice(2)
const out = resolve(folder)
mkdirSync(out, { recursive: true })
const maps = task === 'maps'
const data = readFileSync(resolve(out, 'records.json'))
// Keep the portable file small. Source paths and crop coordinates come
// directly from the game registry, including the three dungeon/field skins.
const required = new Set(JSON.parse(data).flatMap((s) => Object.values(s.cast).map(modelOf)))
const url = (u) => 'data:image/png;base64,' + readFileSync(fileURLToPath(u)).toString('base64')
function register() {
  const poses = {}
  for (const id of required) {
    const [src, x, y] = figures[id]
    poses[id] = [url(src), x, y]
  }
  return (
    'export const figures=' +
    JSON.stringify(poses) +
    ';' +
    Object.entries({ hillsFiles, belfryFiles, kilnFiles })
      .map(
        ([name, files]) =>
          'export const ' + name + '=' + JSON.stringify({ leather: url(files.leather) }) + ';'
      )
      .join('')
  )
}
const res = await build({
  configFile: false,
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  publicDir: false,
  logLevel: 'warn',
  base: './',
  plugins: [
    {
      name: 'offline-frame',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/exploration/masters.ts')) {
          if (!maps) return register()
          const imports = []
          const rest = code.replace(
            /new URL\(\s*'([^']+)'\s*,\s*import.meta.url\s*\)\s*\.href/g,
            (_, path) => {
              const alias = 'master' + imports.length
              imports.push('import ' + alias + ' from ' + JSON.stringify(path))
              return alias
            }
          )
          if (rest.includes('import.meta.url')) throw Error('Unmapped art URL')
          return imports.join('\n') + '\n' + rest
        }
        if (maps && id.endsWith('/src/exploration/ground.ts')) {
          return `import {render} from './landscape.js'
      export const scenery=m=>({close(){},draw(ctx,x,y){ctx.putImageData(render(m,x,y,680,540),0,0);return true}})`
        }
        // Preview the seven exact Frame themes without creating a live Journey.
        if (!maps && id.endsWith('/src/journey/Art.tsx')) {
          if (!code.includes('const t = region(j)')) throw Error('Check Frame adapter')
          return code
            .replace('const t = region(j)', 'const t = j')
            .replace(
              "import crossing from '../../docs/visual/approved/interface-04c-v5/Crossing.png'",
              "const crossing = ''"
            )
            .replace(
              /const rooms = import\.meta\.glob\([\s\S]*?as Record<string, string>/,
              'const rooms = {}'
            )
        }
      },
    },
  ],
  build: {
    write: false,
    target: 'es2022',
    assetsInlineLimit: 5e7,
    lib: {
      entry: resolve('scripts/review21', maps ? 'maps.ts' : 'preview.tsx'),
      formats: ['iife'],
      name: 'Review',
    },
    minify: true,
    cssCodeSplit: false,
  },
})
const assets = res[0].output
const css = assets.find((f) => f.fileName.endsWith('.css'))?.source ?? ''
const script = assets.find((f) => f.type === 'chunk').code.replaceAll(/<\/script/gi, '<\\/script')
if (maps) {
  const { chromium } = await import('@playwright/test')
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    const page = await browser.newPage()
    page.on('pageerror', (e) => console.error(e))
    await page.setContent('<!doctype html><body><script>' + script + '</script></body>')
    let files = []
    for (const [i, s] of JSON.parse(data).entries()) {
      const seed = Number(
        process.env['MAP' + i] ?? process.env.MAPSEED ?? [30, 10, 20, 20, 10, 3, 30][i]
      )
      const frame = await page.evaluate(
        ([i, look, seed]) => window.paint(i, look, seed),
        [i, s.cast.enemy0, seed]
      )
      files.push(frame)
      console.log(s.title, frame.n, frame.x, frame.y)
      writeFileSync(resolve(out, 'map' + i + '.png'), Buffer.from(frame.url.split(',')[1], 'base64'))
    }
    writeFileSync(resolve(out, 'maps.json'), JSON.stringify(files))
  } finally {
    await browser.close()
  }
} else {
  const maps = readFileSync(resolve(out, 'maps.json'), 'utf8')
  const records = gzipSync(data).toString('base64')
  const licenses = [
    'react',
    'react-dom',
    'scheduler',
    '@fontsource/jersey-10',
    '@fontsource/nunito-sans',
  ]
  const notices = [
    readFileSync('SOURCES.md', 'utf8'),
    ...licenses.map(
      (name) => name + '/LICENSE\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8')
    ),
  ]
    .join('\n\n')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>MUTTS Crawl · Group Encounters · Review 21</title><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>${css}</style></head><body><div id="root"></div><template id="notices">${notices}</template><script>window.maps=${maps};window.tape='${records}'</script><script>${script}</script></body></html>`
  writeFileSync(resolve(out, 'MUTTS-Review-21.html'), html)
  console.log(html.length, 'bytes')
}
