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

test('the official sprites, Full Title launcher and Golden M favicon match their references', () => {
  verifyApprovedFiles('launcher-01', 'e0270c9f02ab41e38b496049cc2d189bd523614411e410ebba9a0a7779cd2235')
  verifyApprovedFiles('favicon-01', '2f698441ce35c7e1707b1deeea36e83fceeb0ccf08b4d247a70b35d98d682b08')
  expect(digest('docs/visual/source-grid-128/characters.png')).toBe(
    'fe3e1a3d28217a85a7c194dbc0eee826b7466a0b29fda292828d033b4707da66'
  )
  expect(
    ['favicon.png', 'icon-192.png', 'icon-512.png'].map((file) => digest('public/' + file))
  ).toEqual([
    digest('docs/visual/approved/favicon-01/01-Golden-M.png'),
    '1a2828981f8761b3b28ff0cc67af132a2f052f128bddbcb714fa166878605216',
    '84e44aba30b2530b9ab276210e919f35e57fec05c45f12f82de517f3cc15ed2f',
  ])
})

function verifyApprovedFiles(set: string, expected: string) {
  const folder = 'docs/visual/approved/' + set
  const manifest = folder + '/SHA256SUMS'
  expect(digest(manifest)).toBe(expected)
  for (const entry of readFileSync(manifest, 'utf8').trim().split('\n')) {
    const [hash, file] = entry.split('  ')
    expect(digest(folder + '/' + file), file).toBe(hash)
  }
}

test('retired assets stay out of active references, game files and releases even if renamed', () => {
  const retired = new Set(
    readFileSync(archive + '/retired.sha256', 'utf8')
      .trim()
      .split('\n')
      .map((line) => line.slice(0, 64))
  )
  expect(retired.has(digest(archive + '/original-design-sheet.png'))).toBe(true)
  const files = globSync('{src,public,dist,docs/visual/source-grid-128,docs/visual/approved}/**/*')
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
