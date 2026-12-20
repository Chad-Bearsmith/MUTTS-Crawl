import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname } from 'node:path'
import { encode, journey } from '../src/journey/journey.ts'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const install = (page: Page) => button(page, 'Install Game')
async function offer(page: Page, outcome: 'accepted' | 'dismissed') {
  return page.evaluate((outcome) => {
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      async prompt() {
        document.body.dataset.prompts = String(1 + Number(document.body.dataset.prompts ?? 0))
      },
      userChoice: Promise.resolve({ outcome }),
    })
    window.dispatchEvent(event)
    return event.defaultPrevented
  }, outcome)
}

test.describe('Install Game', () => {
  test.use({ serviceWorkers: 'block', viewport: { width: 960, height: 540 } })
  test.beforeEach(async ({ page }) => {
    // Supply a controllable, one-use event even on non-installable Chromium.
    await page.addInitScript(() =>
      window.addEventListener('beforeinstallprompt', (e) => {
        if (e.isTrusted) {
          e.preventDefault()
          e.stopImmediatePropagation()
        }
      })
    )
  })
  test('Settings only offers a live prompt, once per request', async ({ page }) => {
    await page.goto('./')
    await button(page, 'Settings').click()
    await expect(install(page)).toHaveCount(0)
    await expect(button(page, 'Install Update')).toHaveCount(0)
    await button(page, 'Back').click()
    expect(await offer(page, 'dismissed')).toBe(true)
    await expect(install(page)).toHaveCount(0)
    await button(page, 'Settings').click()
    await expect(page.locator('body')).not.toHaveAttribute('data-prompts', '1')
    await expect(install(page)).toBeInViewport({ ratio: 1 })
    await expect(button(page, 'Back')).toBeInViewport({ ratio: 1 })
    await install(page).click()
    await expect(page.locator('body')).toHaveAttribute('data-prompts', '1')
    await expect(install(page)).toHaveCount(0)
    await offer(page, 'accepted')
    await install(page).click()
    await expect(page.locator('body')).toHaveAttribute('data-prompts', '2')
    await expect(install(page)).toHaveCount(0)
  })
  test('in-browser fullscreen stays installable, an external installation removes the button', async ({
    page,
  }) => {
    await page.goto('./')
    await button(page, 'Settings').click()
    await button(page, 'Toggle Fullscreen').click()
    await offer(page, 'accepted')
    await expect(install(page)).toBeVisible()
    await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')))
    await expect(install(page)).toHaveCount(0)
  })
  test('iPad Home Screen steps stay inside the game and disappear for installed launches', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'platform', { value: 'MacIntel' })
      Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 })
      Object.defineProperty(navigator, 'standalone', { value: location.hash === '#app' })
      Object.defineProperty(document, 'fullscreenEnabled', { value: false })
    })
    await page.goto('./')
    await button(page, 'Settings').click()
    await install(page).click()
    const help = page.getByRole('dialog', { name: 'Install Game' })
    await expect(help).toBeInViewport({ ratio: 1 })
    await expect(help).toContainText('Add to Home Screen')
    await button(page, 'Close').click()
    await page.goto('./#app')
    await page.reload()
    await button(page, 'Settings').click()
    await expect(install(page)).toHaveCount(0)
  })
  test('no prompt in an installed fullscreen app', async ({ page }) => {
    await page.addInitScript(() => {
      const media = window.matchMedia.bind(window)
      window.matchMedia = (query) => media(query === '(display-mode: fullscreen)' ? 'all' : query)
    })
    await page.goto('./')
    await button(page, 'Settings').click()
    await offer(page, 'accepted')
    await expect(install(page)).toHaveCount(0)
  })
})

// Serve real production files and the actual worker on a separate origin.
// Only the index marker and cache revision change between releases.
test('automatic update protects Journeys, other tabs, drafts and the last working offline copy', async ({
  page,
  context,
}) => {
  test.setTimeout(90000)
  const html = readFileSync('dist/index.html', 'utf8')
  const worker = readFileSync('dist/sw.js', 'utf8')
  const types: Record<string, string> = {
    '.js': 'text/javascript',
    '.html': 'text/html',
    '.css': 'text/css',
    '.png': 'image/png',
    '.wav': 'audio/wav',
    '.woff2': 'font/woff2',
    '.webmanifest': 'application/manifest+json',
  }
  let build = 1,
    downloaded = 0
  const server = createServer((req, res) => {
    const path =
      decodeURIComponent(new URL(req.url!, 'http://localhost').pathname).replace(
        /^\/MUTTS-Crawl\//,
        ''
      ) || 'index.html'
    if (path.includes('..') || !/^([\w.-]+|assets\/[\w .-]+)$/.test(path)) {
      res.writeHead(404).end()
      return
    }
    const index = html.replace('<html ', '<html data-build="' + build + '" ')
    if (path.endsWith('.wav')) downloaded++
    try {
      const data =
        path === 'sw.js'
          ? worker
              .replace(/const VERSION='[^']+'/, "const VERSION='update-test-" + build + "'")
              .replace(JSON.stringify(html), JSON.stringify(index))
          : path === 'index.html'
            ? build === 3
              ? html
              : index
            : readFileSync('dist/' + path)
      res
        .writeHead(200, {
          'content-type': types[extname(path)] ?? 'text/plain',
          'cache-control': 'no-cache',
        })
        .end(data)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') throw Error('No server')
  const url = 'http://127.0.0.1:' + address.port + '/MUTTS-Crawl/'
  const revision = page.locator('html')
  const reconnect = () => page.evaluate(() => window.dispatchEvent(new Event('online')))
  const waiting = () => page.evaluate(async () => !!(await navigator.serviceWorker.ready).waiting)
  const ready = () => page.waitForFunction(() => !!navigator.serviceWorker.controller)
  try {
    await page.goto(url)
    await button(page, 'Manage Saves').click()
    await page.locator('input[type=file]').setInputFiles({
      name: 'journey.json',
      mimeType: 'application/json',
      buffer: Buffer.from(encode(journey(2, 2))),
    })
    await expect(button(page, 'Export')).toBeVisible()
    await ready()
    await button(page, 'Back').click()
    await button(page, 'Continue').click()
    await page.locator('.saves button').first().click()
    await expect(button(page, 'Leave Town')).toBeVisible()
    expect(downloaded).toBeGreaterThan(0)
    downloaded = 0
    build = 2
    await reconnect()
    await expect.poll(waiting, { timeout: 20000 }).toBe(true)
    await expect(revision).toHaveAttribute('data-build', '1')
    expect(downloaded).toBe(0)
    const other = await context.newPage()
    await other.goto(url)
    await button(other, 'Settings').click()
    await expect(button(other, 'Install Update')).toHaveCount(0)
    await button(other, 'Back').click()
    await expect(other.locator('html')).toHaveAttribute('data-build', '1')
    await other.close()
    await page.bringToFront()
    await expect(button(page, 'Leave Town')).toBeVisible()
    await button(page, 'Menu').click()
    await button(page, 'Return to Title').click()
    await expect(revision).toHaveAttribute('data-build', '2', { timeout: 15000 })
    await ready()
    await button(page, 'Continue').click()
    await expect(page.locator('.saves button')).toHaveCount(1)
    await button(page, 'Back').click()
    // Simulate stale CDN HTML. The downloaded worker must fail installation.
    build = 3
    const rejected = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready
      return new Promise<boolean>((resolve) => {
        reg.addEventListener(
          'updatefound',
          () => {
            const candidate = reg.installing!
            candidate.addEventListener('statechange', () => {
              if (candidate.state === 'redundant') resolve(true)
              if (candidate.state === 'installed') resolve(false)
            })
          },
          { once: true }
        )
        window.dispatchEvent(new Event('online'))
      })
    })
    expect(rejected).toBe(true)
    expect(await page.evaluate(() => caches.keys())).toHaveLength(1)
    await context.setOffline(true)
    await page.reload()
    await expect(revision).toHaveAttribute('data-build', '2')
    await button(page, 'New Journey').click()
    await expect(button(page, 'Rolled Builds')).toBeVisible()
    build = 4
    await context.setOffline(false)
    await reconnect()
    await expect.poll(waiting, { timeout: 20000 }).toBe(true)
    await expect(button(page, 'Rolled Builds')).toBeVisible()
    await button(page, 'Back').click()
    await expect(revision).toHaveAttribute('data-build', '4', { timeout: 15000 })
    await expect(button(page, 'New Journey')).toBeVisible()
    build = 5
    await reconnect()
    await expect(revision).toHaveAttribute('data-build', '5', { timeout: 15000 })
    await expect(button(page, 'New Journey')).toBeVisible()
  } finally {
    server.closeAllConnections()
    server.close()
  }
})
