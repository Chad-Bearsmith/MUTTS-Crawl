// Version the offline shell by its final bytes, including the worker policy.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
const dir = process.argv[2] ?? 'dist'
const licenses = [
  'react/LICENSE',
  'react-dom/LICENSE',
  'scheduler/LICENSE',
  '@fontsource/jersey-10/LICENSE',
  '@fontsource/nunito-sans/LICENSE',
]
writeFileSync(
  dir + '/notices.txt',
  [
    readFileSync('SOURCES.md', 'utf8'),
    ...licenses.map((file) => file + '\n' + readFileSync('node_modules/' + file, 'utf8')),
  ].join('\n\n')
)
const files = readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== 'sw.js')
  .map(
    (f) => f.parentPath.slice(dir.length).replace(/^\//, '') + (f.parentPath === dir ? '' : '/') + f.name
  )
  .sort()
const source = readFileSync('scripts/worker.js', 'utf8')
const hash = createHash('sha256').update(source)
for (const path of files) hash.update(path).update(readFileSync(dir + '/' + path))
writeFileSync(
  dir + '/sw.js',
  `const VERSION='${hash.digest('hex').slice(0, 16)}', FILES=${JSON.stringify(files)}, INDEX_HTML=${JSON.stringify(readFileSync(dir + '/index.html', 'utf8'))};\n` +
    source
)
