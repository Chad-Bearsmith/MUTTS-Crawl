// Only patch the verified public release of a02c9d6. Never publish the 8.5 notice.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const base = 'https://chad-bearsmith.github.io/MUTTS-Crawl/'
const hash = (bytes) => createHash('sha256').update(bytes)
const fetchFile = (name) =>
  execFileSync('curl', ['-fsS', '--retry', '3', '--max-time', '60', base + name], {
    maxBuffer: 8 * 1024 * 1024,
  })
const worker = fetchFile('sw.js')
assert.equal(
  hash(worker).digest('hex'),
  '7b78ad0938876f94957f5b7afa1990c4c0017fe2760ea6bf0c359767bcf0ac28'
)
const source = readFileSync('scripts/worker.js', 'utf8')
const files = JSON.parse(worker.toString().split('FILES=')[1].split(';')[0])
const site = new Map(files.map((name) => [name, fetchFile(name)]))
function digest() {
  const sha = hash(source)
  for (const [name, data] of site) sha.update(name).update(data)
  return sha.digest('hex')
}
assert.equal(digest(), '248bb0c032c8b3f4746617f7e1c7dc629886668036b35181ee95d58a8b7113b5')

const icons = {
  'favicon.png': '7a513679a170825aeccff195681e4525b82e49bab6a44f03bee50a43aefb0607',
  'icon-192.png': '1a2828981f8761b3b28ff0cc67af132a2f052f128bddbcb714fa166878605216',
  'icon-512.png': '84e44aba30b2530b9ab276210e919f35e57fec05c45f12f82de517f3cc15ed2f',
}
for (const [name, sha] of Object.entries(icons)) {
  const image = readFileSync('public/' + name)
  assert.equal(hash(image).digest('hex'), sha)
  site.set(name, image)
  const url = name + '?v=' + sha.slice(0, 8)
  for (const path of ['index.html', 'manifest.webmanifest']) {
    site.set(path, Buffer.from(site.get(path).toString().replaceAll(name, url)))
  }
  files.push(url)
}
const version = digest().slice(0, 16)
site.set(
  'sw.js',
  Buffer.from("const VERSION='" + version + "', FILES=" + JSON.stringify(files) + ';\n' + source)
)
console.log('Updated offline release', version)
mkdirSync('icons-release')
mkdirSync('icons-release/assets')
for (const [name, data] of site) writeFileSync('icons-release/' + name, data)
