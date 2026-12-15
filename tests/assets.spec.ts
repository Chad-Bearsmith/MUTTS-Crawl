import { globSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { expect, test } from '@playwright/test'

test('8.5 keeps the reference and launcher out of the build', () => {
  expect(readdirSync('dist')).toEqual(['index.html'])
  expect(globSync('src/**/*.{png,webp,avif,jpg,jpeg,gif,svg,ico,bmp,mp3,wav,ogg,woff,woff2}')).toEqual(
    []
  )
  expect(readdirSync('public').sort()).toEqual([
    'favicon.png',
    'icon-192.png',
    'icon-512.png',
    'manifest.webmanifest',
  ])
})

const archive = 'docs/visual/retired-do-not-use'
const digest = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex')

test('the official sprites and approved Twin Flames exports remain unchanged', () => {
  expect(digest('docs/visual/source-grid-128/characters.png')).toBe(
    'fe3e1a3d28217a85a7c194dbc0eee826b7466a0b29fda292828d033b4707da66'
  )
  expect(
    ['favicon.png', 'icon-192.png', 'icon-512.png'].map((file) => digest('public/' + file))
  ).toEqual([
    '76a7285044dd130a9f2dacb14c4ce5a84b3c388c16e3569b334c36c6bc12d1a9',
    '7b2fd93e69a92de1971e85f1fdd17d3a5190e4e494153025f58b25ca32e54da7',
    '78db37fb53b9b0428168e83922e0e410f00086a2785d8a8f86eaf84e3e638db5',
  ])
})

test('retired assets stay out of active references, game files and releases even if renamed', () => {
  const retired = new Set(
    readFileSync(archive + '/retired.sha256', 'utf8')
      .trim()
      .split('\n')
      .map((line) => line.slice(0, 64))
  )
  expect(retired.has(digest(archive + '/original-design-sheet.png'))).toBe(true)
  const files = globSync('{src,public,dist,docs/visual/source-grid-128}/**/*')
  expect(files.filter((file) => statSync(file).isFile() && retired.has(digest(file)))).toEqual([])
})

test('no route starts gameplay, loads assets or installs a worker', async ({ page }) => {
  const resources: string[] = []
  page.on('request', (r) => {
    if (!r.isNavigationRequest()) resources.push(r.url())
  })
  for (const hash of ['', '#duel', '#encounters', '#journey']) {
    await page.goto('./' + hash)
    await expect(page.getByText(/Gameplay is unavailable/)).toBeVisible()
    await expect(
      page.locator('script, link, style, canvas, button, a, input, img, audio, video')
    ).toHaveCount(0)
  }
  expect(resources).toEqual([])
  expect(
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)
  ).toBe(0)
})
