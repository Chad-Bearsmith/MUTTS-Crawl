import { expect, test, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const fullscreen = (page: Page) =>
  page.evaluate(() => document.fullscreenElement === document.documentElement)
const pixels = (page: Page) =>
  page.locator('.game-window').evaluate((el) => {
    const r = el.getBoundingClientRect()
    return [r.x, r.y, r.width, r.height].map((n) => Math.round(n * devicePixelRatio))
  })

test.use({ serviceWorkers: 'block' })

test.describe('phone title menu', () => {
  test.use({
    viewport: { width: 844, height: 330 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  })

  test('first tap enters fullscreen, manual exit sticks and scaling always uses whole pixels', async ({
    page,
  }) => {
    await page.goto('./')
    const settings = button(page, 'Settings')
    const toggle = button(page, 'Toggle Fullscreen')
    await expect(settings).toBeVisible()
    expect(await fullscreen(page)).toBe(false)
    expect(await pixels(page)).toEqual([786, 225, 960, 540])
    // Chromium can refuse to resize its host window while in fullscreen.
    // Check the scale boundary in a tab, then vary only the safe area.
    for (const [height, frame] of [
      [359, [786, 268, 960, 540]],
      [360, [306, 0, 1920, 1080]],
    ] as const) {
      await page.setViewportSize({ width: 844, height })
      await expect.poll(() => pixels(page)).toEqual(frame)
    }
    await page.addStyleTag({ content: ':root:not(:fullscreen) body { padding-bottom: 60px }' })
    await page.setViewportSize({ width: 844, height: 390 })
    await expect.poll(() => pixels(page)).toEqual([786, 225, 960, 540])
    await settings.tap()
    await expect.poll(() => fullscreen(page)).toBe(true)
    await expect(toggle).toBeVisible()
    await expect.poll(() => pixels(page)).toEqual([306, 45, 1920, 1080])
    await toggle.tap()
    await expect.poll(() => fullscreen(page)).toBe(false)
    await expect.poll(() => pixels(page)).toEqual([786, 225, 960, 540])
    await button(page, 'Back').tap()
    await settings.tap()
    await expect(toggle).toBeVisible()
    expect(await fullscreen(page)).toBe(false)
    await toggle.tap()
    await expect.poll(() => fullscreen(page)).toBe(true)
  })

  test('a declined request leaves the choice usable and the manual control available', async ({
    page,
  }) => {
    await page.goto('./')
    await page.evaluate(() => {
      let calls = 0
      Object.defineProperty(document.documentElement, 'requestFullscreen', {
        configurable: true,
        value: () => {
          document.documentElement.dataset.attempts = String(++calls)
          return Promise.reject(new DOMException('Denied', 'NotAllowedError'))
        },
      })
    })
    await button(page, 'Continue').tap()
    await expect(page.getByText('No Journeys Saved')).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-attempts', '1')
    await button(page, 'Back').tap()
    await button(page, 'Settings').tap()
    const toggle = button(page, 'Toggle Fullscreen')
    await expect(toggle).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-attempts', '1')
    await toggle.tap()
    await expect(page.getByText('Fullscreen unavailable.')).toBeVisible()
    await page.evaluate(() => Reflect.deleteProperty(document.documentElement, 'requestFullscreen'))
    await toggle.tap()
    await expect.poll(() => fullscreen(page)).toBe(true)
    await expect(page.getByText('Fullscreen unavailable.')).toHaveCount(0)
  })

  test('a fullscreen app launch skips the redundant browser request', async ({ page }) => {
    await page.addInitScript(() => {
      const media = window.matchMedia.bind(window)
      window.matchMedia = (query) => media(query === '(display-mode: fullscreen)' ? 'all' : query)
    })
    await page.goto('./')
    await button(page, 'New Journey').tap()
    await expect(button(page, 'Rolled Builds')).toBeVisible()
    expect(await fullscreen(page)).toBe(false)
  })

  test('unsupported phones can start a Journey without a fullscreen API', async ({ page }) => {
    await page.addInitScript(() =>
      Object.defineProperty(document, 'fullscreenEnabled', { value: false })
    )
    await page.goto('./')
    await button(page, 'New Journey').tap()
    await expect(button(page, 'Rolled Builds')).toBeVisible()
    expect(await fullscreen(page)).toBe(false)
  })
})

test('a desktop tab stays windowed until the player uses Settings', async ({ page }) => {
  await page.goto('./')
  await button(page, 'Settings').click()
  const toggle = button(page, 'Toggle Fullscreen')
  await expect(toggle).toBeVisible()
  expect(await fullscreen(page)).toBe(false)
  await toggle.click()
  await expect.poll(() => fullscreen(page)).toBe(true)
  await toggle.click()
  await expect.poll(() => fullscreen(page)).toBe(false)
})

test('an installed app that launched in standalone mode retries on the first menu choice', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const media = window.matchMedia.bind(window)
    window.matchMedia = (query) => media(query.includes('(display-mode: standalone)') ? 'all' : query)
  })
  await page.goto('./')
  await button(page, 'Manage Saves').click()
  await expect.poll(() => fullscreen(page)).toBe(true)
  await expect(page.getByText('Import Journey')).toBeVisible()
})
