import { globSync, readFileSync, readdirSync } from 'node:fs'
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
  const reference = readFileSync('docs/visual/approved-eight.png')
  expect(createHash('sha256').update(reference).digest('hex')).toBe(
    '0a3e5b4255ee19c9282eb5b4d13ce447100fd0217f07d8cc8a727690538a88c2'
  )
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
