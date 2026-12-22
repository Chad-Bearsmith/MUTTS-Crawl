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

  test('first tap enters fullscreen, browser exit recovers on the next interaction and scaling always uses whole pixels', async ({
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
    await expect(toggle).toHaveCount(0)
    await expect.poll(() => pixels(page)).toEqual([306, 45, 1920, 1080])
    await page.evaluate(() => document.exitFullscreen())
    await expect.poll(() => fullscreen(page)).toBe(false)
    await expect.poll(() => pixels(page)).toEqual([786, 225, 960, 540])
    await button(page, 'Back').tap()
    await expect.poll(() => fullscreen(page)).toBe(true)
  })

  test('a denied phone can keep playing and request fullscreen again on resume', async ({ page }) => {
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
    await expect(toggle).toHaveCount(0)
    await expect(page.locator('html')).toHaveAttribute('data-attempts', '1')
    await page.evaluate(() => {
      Reflect.deleteProperty(document.documentElement, 'requestFullscreen')
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await button(page, 'Back').tap()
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

test.describe('mobile browser controls', () => {
  test.use({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  })
  // Mobile chrome can change the visual viewport, including its origin and
  // dynamic safe insets, without changing the available layout dimensions.
  async function overlay(page: Page, height: number, top = 0, bottom = 0) {
    await page.evaluate(
      async ({ height, top, bottom }) => {
        const v = window.visualViewport!
        Object.defineProperties(v, {
          height: { configurable: true, value: height },
          offsetTop: { configurable: true, value: top },
        })
        document.body.style.paddingBottom = bottom + 'px'
        v.dispatchEvent(new Event('resize'))
        v.dispatchEvent(new Event('scroll'))
        window.dispatchEvent(new Event('resize'))
        await new Promise(requestAnimationFrame)
      },
      { height, top, bottom }
    )
  }
  test('browser bars, dropdowns and status insets leave the phone frame and touch controls in place', async ({
    page,
  }) => {
    await page.addInitScript(() =>
      Object.defineProperty(document, 'fullscreenEnabled', { value: false })
    )
    await page.goto('./')
    await button(page, 'Settings').tap()
    const back = button(page, 'Back')
    const target = await back.boundingBox()
    expect(await pixels(page)).toEqual([306, 45, 1920, 1080])
    for (const h of [372, 360, 359, 330, 390]) {
      await overlay(page, h, 390 - h, h < 360 ? 36 : 0)
      expect(await pixels(page)).toEqual([306, 45, 1920, 1080])
      expect(await back.boundingBox()).toEqual(target)
    }
    await back.tap()
    await button(page, 'New Journey').tap()
    await expect(button(page, 'Rolled Builds')).toBeVisible()
    const input = page.getByRole('textbox', { name: 'Name' })
    await input.focus()
    await overlay(page, 144)
    await expect(input).toBeFocused()
    expect(await pixels(page)).toEqual([306, 45, 1920, 1080])
    await overlay(page, 390)
    await input.blur()
    // A real window change still refits, including falling below native size.
    await page.setViewportSize({ width: 620, height: 320 })
    await expect.poll(() => pixels(page)).toEqual([450, 210, 960, 540])
    await page.setViewportSize({ width: 300, height: 160 })
    await expect(page.getByRole('status')).toContainText('Enlarge')
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(button(page, 'Rolled Builds')).toBeVisible()
  })
  test('an overlay between fullscreen entry and its change event keeps the fitted frame', async ({
    page,
  }) => {
    await page.goto('./')
    await button(page, 'Settings').waitFor()
    await page.evaluate(() => {
      // The Fullscreen API can resolve before the next rendering step
      // delivers fullscreenchange. Deliver that event explicitly below.
      const root = document.documentElement
      Object.defineProperty(root, 'requestFullscreen', {
        value: async () => {
          Object.defineProperty(document, 'fullscreenElement', { value: root })
        },
      })
    })
    await button(page, 'Settings').tap()
    expect(await fullscreen(page)).toBe(true)
    await overlay(page, 314, 24, 40)
    expect(await pixels(page)).toEqual([306, 45, 1920, 1080])
    await page.evaluate(() => document.dispatchEvent(new Event('fullscreenchange')))
    expect(await pixels(page)).toEqual([306, 45, 1920, 1080])
    await overlay(page, 390)
    await button(page, 'Back').tap()
    await expect(button(page, 'New Journey')).toBeVisible()
  })
  test('fullscreen keeps the native scale through temporary overlays and resume', async ({ page }) => {
    await page.goto('./')
    await button(page, 'Settings').tap()
    await expect.poll(() => fullscreen(page)).toBe(true)
    await overlay(page, 314, 24, 40)
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    expect(await pixels(page)).toEqual([306, 45, 1920, 1080])
    await overlay(page, 390)
    await button(page, 'Back').tap()
    await expect(button(page, 'New Journey')).toBeVisible()
  })
  test('portrait fallback remains landscape and keeps an open dialog anchored when system UI appears', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.addInitScript(() => {
      Object.defineProperty(document, 'fullscreenEnabled', { value: false })
      Object.defineProperty(screen.orientation, 'lock', { value: () => Promise.reject() })
      Object.defineProperty(navigator, 'platform', { value: 'MacIntel' })
      Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 })
    })
    await page.goto('./')
    await button(page, 'Settings').tap()
    await button(page, 'Install Game').tap()
    const dialog = page.getByRole('dialog')
    const bounds = await dialog.boundingBox()
    await overlay(page, 752, 32, 18)
    expect(await pixels(page)).toEqual([45, 306, 1080, 1920])
    expect(await dialog.boundingBox()).toEqual(bounds)
    await button(page, 'Close').tap()
  })
})

// A 2316 × 1080 phone at DPR 3. In the installed app Android may remove
// both bars from the entire CSS viewport, including svh and lvh.
test.describe('installed phone window', () => {
  test.use({
    screen: { width: 772, height: 360 },
    viewport: { width: 772, height: 360 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  })
  for (const display of ['fullscreen', 'standalone']) {
    test(
      display + ' retains the measured 2× frame under Android system bars',
      async ({ page, context }) => {
        await page.addInitScript((mode) => {
          const media = window.matchMedia.bind(window)
          window.matchMedia = (q) => media(q === '(display-mode: ' + mode + ')' ? 'all' : q)
          Object.defineProperty(document, 'fullscreenEnabled', { value: false })
          document.addEventListener('readystatechange', () => {
            if (document.readyState === 'interactive') document.body.style.paddingLeft = '32px'
          })
        }, display)
        const session = await context.newCDPSession(page)
        async function resize(width: number, height: number, x = 0, y = 0) {
          await session.send('Emulation.setDeviceMetricsOverride', {
            width,
            height,
            deviceScaleFactor: 3,
            mobile: true,
            screenWidth: 772,
            screenHeight: 360,
            positionX: x,
            positionY: y,
            screenOrientation: { type: 'landscapePrimary', angle: 90 },
          })
          await expect
            .poll(() => page.evaluate(() => [innerWidth, innerHeight]))
            .toEqual([width, height])
          await page.evaluate(
            () =>
              new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))
              )
          )
        }
        await page.goto('./')
        await resize(772, 360)
        await button(page, 'Settings').tap()
        const start = await pixels(page)
        expect(start.slice(2)).toEqual([1920, 1080])
        const back = button(page, 'Back')
        const target = (await back.boundingBox())!
        for (const [w, h, x, y] of [
          [760, 349, 0, 11],
          [727, 332, 0, 28],
          [772, 360, 0, 0],
          [727, 332, 45, 28],
          [772, 360, 0, 0],
        ]) {
          await resize(w, h, x, y)
          const [left, top, width, height] = await pixels(page)
          expect([left + x * 3, top + y * 3, width, height]).toEqual(start)
          const box = (await back.boundingBox())!
          expect(box.x + x).toBeCloseTo(target.x, 1)
          expect(box.y + y).toBeCloseTo(target.y, 1)
        }
        await resize(727, 332, 0, 28)
        await back.tap()
        await expect(button(page, 'New Journey')).toBeVisible()
        // A materially smaller split window must still fit and pause as usual.
        await resize(480, 260)
        expect((await pixels(page)).slice(2)).toEqual([960, 540])
        await resize(300, 160)
        await expect(page.getByRole('status')).toContainText('Enlarge')
        await resize(772, 360)
        expect((await pixels(page)).slice(2)).toEqual([1920, 1080])
      }
    )
  }
})
