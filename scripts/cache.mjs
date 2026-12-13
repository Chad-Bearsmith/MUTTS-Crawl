// Version the offline shell by its final bytes, including the worker policy.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
const licenses = [
  'react/LICENSE',
  'react-dom/LICENSE',
  'scheduler/LICENSE',
  'phaser/LICENSE.md',
  'eventemitter3/LICENSE',
  '@fontsource/jersey-10/LICENSE',
  '@fontsource/nunito-sans/LICENSE',
]
writeFileSync(
  'dist/notices.txt',
  [
    readFileSync('SOURCES.md', 'utf8'),
    ...licenses.map((file) => file + '\n' + readFileSync('node_modules/' + file, 'utf8')),
  ].join('\n\n')
)
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== 'sw.js')
  .map((f) => f.parentPath.slice(4).replace(/^\//, '') + (f.parentPath === 'dist' ? '' : '/') + f.name)
  .sort()
const source = readFileSync('scripts/worker.js', 'utf8')
const hash = createHash('sha256').update(source)
for (const path of files) hash.update(path).update(readFileSync('dist/' + path))
writeFileSync(
  'dist/sw.js',
  `const VERSION='${hash.digest('hex').slice(0, 16)}', FILES=${JSON.stringify(files)};\n` + source
)
