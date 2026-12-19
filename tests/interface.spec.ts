import { expect, test, type Page } from '@playwright/test'
import { advance, journey, encode, type Journey } from '../src/journey/journey.ts'
import { visit } from '../scripts/play-route.ts'
import { pick } from '../scripts/policy.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
test.use({ viewport: { width: 960, height: 540 }, hasTouch: true })

async function loadJourney(page: Page, j: Journey) {
  await page.goto('./')
  await button(page, 'Manage Saves').click()
  await page.locator('input[type=file]').setInputFiles({
    name: 'review.json',
    mimeType: 'application/json',
    buffer: Buffer.from(encode(j)),
  })
  await expect(button(page, 'Export')).toBeVisible()
  const overflow = () => page.locator('.saves').evaluate((el) => el.scrollWidth - el.clientWidth)
  expect(await overflow()).toBe(0)
  await button(page, 'Back').click()
  await button(page, 'Continue').click()
  await expect(page.locator('.saves button')).toBeVisible()
  expect(await overflow()).toBe(0)
  await page.locator('.saves button').click()
}

test('Earlier combat choices stay out of Continue and the original file remains exportable', async ({
  page,
}) => {
  const raw = JSON.stringify({ ...JSON.parse(encode(journey(0, 0))), version: 'journey-v10' })
  await page.goto('./')
  await page.evaluate(
    (raw) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('mutts-crawl', 1)
        req.onupgradeneeded = () => req.result.createObjectStore('runs')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => {
          const tx = req.result.transaction('runs', 'readwrite')
          tx.objectStore('runs').put(
            JSON.stringify({ time: 1234, place: 'Town', raw }),
            'journey-v10/old'
          )
          tx.oncomplete = () => {
            req.result.close()
            resolve()
          }
          tx.onabort = () => reject(tx.error)
        }
      }),
    raw
  )
  await button(page, 'Continue').click()
  await expect(page.getByText('No Journeys Saved')).toBeVisible()
  await button(page, 'Back').click()
  await button(page, 'Manage Saves').click()
  await expect(page.getByText('Earlier Playtest · Export Only')).toBeVisible()
  const downloaded = page.waitForEvent('download')
  await button(page, 'Export').click()
  const file = await downloaded
  const chunks = []
  for await (const chunk of await file.createReadStream()) chunks.push(chunk)
  expect(Buffer.concat(chunks).toString()).toBe(raw)
})

test('Crossing has one traveler and one stable highlight, including edges and keyboard focus', async ({
  page,
}) => {
  await page.goto('./')
  const selected = page.locator('.crossing nav .selected')
  await expect(selected).toHaveText('New Journey')
  await expect(page.locator('.crossing .person')).toHaveCount(0)
  for (const y of [299, 300, 301, 302, 303, 304, 305, 306, 307, 342]) {
    await page.mouse.move(y === 342 ? 480 : 351, y)
    await expect(selected).toHaveText('Continue')
    expect(await selected.evaluate((el) => el.matches(':hover'))).toBe(true)
  }
  await page.mouse.move(480, 344)
  await expect(selected).toHaveText('Manage Saves')
  await page.mouse.move(480, 420)
  await page.keyboard.press('Tab')
  await expect(selected).toHaveText('New Journey')
  await expect(selected).toBeFocused()
  await page.mouse.move(485, 420)
  await expect(selected).toHaveText('Settings')
})

test('mixer changes the two audio buses independently and keeps levels across mute and reload', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const gains: GainNode[] = []
    Object.assign(window, { gains })
    const create = AudioContext.prototype.createGain
    AudioContext.prototype.createGain = function () {
      const gain = create.call(this)
      // Feed each bus a looping silent sample. Otherwise Chromium may stop
      // rendering the bus mid-ramp between short title-menu sounds.
      if (gains.length < 2) {
        const source = this.createBufferSource()
        source.buffer = this.createBuffer(1, 128, this.sampleRate)
        source.loop = true
        source.connect(gain)
        source.start()
      }
      gains.push(gain)
      return gain
    }
  })
  const levels = () =>
    page.evaluate(() =>
      (window as Window & typeof globalThis & { gains: GainNode[] }).gains
        .slice(0, 2)
        .map((node) => Math.round(node.gain.value * 100))
    )
  await page.goto('./')
  await button(page, 'Settings').tap()
  const music = page.getByRole('slider', { name: 'Music Volume' })
  const effects = page.getByRole('slider', { name: 'Sound Effects Volume' })
  await expect(music).toHaveValue('100')
  await music.fill('38')
  await music.press('ArrowLeft')
  await expect.poll(levels).toEqual([37, 100])
  await effects.press('Home')
  await page.getByRole('button', { name: /^Music/ }).tap()
  await expect.poll(levels).toEqual([37, 0])
  await page.reload()
  await button(page, 'Settings').tap()
  await expect(page.getByRole('button', { name: /^Music/ })).toHaveAttribute('aria-pressed', 'false')
  await expect(music).toHaveValue('37')
  await expect(effects).toHaveValue('0')
  await effects.fill('75')
  await page.getByRole('button', { name: /^Music/ }).tap()
  await expect.poll(levels).toEqual([37, 75])
})

test('two steps before a repaint, holding, and tapping at a wall stop without a warning or bad save', async ({
  page,
}) => {
  const step = { type: 'stride', dir: 0 } as const
  const j = advance(advance(journey(0, 0), { type: 'explore', native: true }), step)
  const stopped = advance(j, step)
  expect(() => advance(stopped, step)).toThrow('Path blocked')
  await loadJourney(page, j)
  await expect(button(page, 'North')).toBeEnabled()
  await page.evaluate(() => {
    for (let n = 0; n < 2; n++)
      for (const type of ['keydown', 'keyup'])
        window.dispatchEvent(new KeyboardEvent(type, { key: 'ArrowUp', bubbles: true }))
  })
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(220)
  await page.keyboard.up('ArrowUp')
  await button(page, 'North').tap()
  await expect(page.locator('.notice')).toHaveCount(0)
  await button(page, 'Menu').click()
  await button(page, 'Return to Title').click()
  await button(page, 'Manage Saves').click()
  const download = page.waitForEvent('download')
  await button(page, 'Export').click()
  const stream = await (await download).createReadStream()
  const data = await stream.toArray()
  expect(JSON.parse(Buffer.concat(data).toString())).toEqual(JSON.parse(encode(stopped)))
})

// Inspect actual paint in addition to DOM geometry. With the old leather origin the
// boxes were centered, but the entire right inner seam was two pixels farther out.
async function checkPanel(page: Page, combat = false) {
  const card = page.locator('.status-card').first()
  await expect(card).toBeVisible()
  const result = await page.evaluate(
    async ({ png, combat }) => {
      const root = document.querySelector('.game-window')!.getBoundingClientRect()
      const im = new Image()
      im.src = 'data:image/png;base64,' + png
      await im.decode()
      const ctx = Object.assign(document.createElement('canvas'), {
        width: im.naturalWidth,
        height: im.naturalHeight,
      }).getContext('2d')!
      ctx.drawImage(im, 0, 0)
      const data = ctx.getImageData(0, 0, im.width, im.height).data
      const scale = Math.round((root.width * devicePixelRatio) / 960)
      const leftEdge = Math.round(root.x * devicePixelRatio)
      const topEdge = Math.round(root.y * devicePixelRatio)
      const pixel = (x: number, y: number, dx = 0, dy = 0) => {
        const i = 4 * (im.width * (topEdge + scale * y + dy) + leftEdge + scale * x + dx)
        return data[i] * 65536 + data[i + 1] * 256 + data[i + 2]
      }
      const issues: string[] = []
      const bounds = (el: Element) => {
        const r = el.getBoundingClientRect()
        return [r.x - root.x, r.y - root.y, r.width, r.height].map((v) =>
          Math.round((v * 960) / root.width)
        )
      }
      for (const el of document.querySelectorAll(
        '.rail > button,.rail > .pair,.status-card,.balance,.turn-page > button,.turn-page > .pair,.turn-skill,.map-hit'
      )) {
        const [x, , w] = bounds(el)
        if (x !== 696 || w !== 248) issues.push(el.className + ' frame ' + [x, w])
      }
      for (let y = 62; y < 520; y++)
        if (pixel(694, y) !== pixel(945, y, scale - 1) || pixel(695, y, scale - 1) !== pixel(944, y)) {
          issues.push('mismatched seams at ' + y)
          break
        }
      for (const label of document.querySelectorAll(
        '.rail > button > .bitmap:only-child, .rail > .pair button > .bitmap:only-child'
      )) {
        const [x, , w] = bounds(label)
        const [bx, , bw] = bounds(label.parentElement!)
        if (2 * x + w - 2 !== 2 * bx + bw) issues.push('off-center ink ' + label.textContent)
      }
      const cards = [...document.querySelectorAll('.status-card')]
      for (const [i, el] of cards.entries()) {
        const top = 128 + i * 104
        if (bounds(el.querySelector('.portrait')!).join() !== [698, top - 74, 72, 72].join())
          issues.push('portrait')
        if (bounds(el.querySelector('.balance')!).join() !== [696, top, 248, 28].join())
          issues.push('strip')
        const edge = pixel(696, top)
        let left = 960,
          right = 0
        for (let y = top; y < top + 28; y++)
          for (let x = 696; x < 944; x++) {
            const c = pixel(x, y)
            for (let dx = 0; dx < scale; dx++)
              for (let dy = 0; dy < scale; dy++) {
                if (pixel(x, y, dx, dy) !== c && !issues.length)
                  issues.push('split native pixel at ' + [x, y])
              }
            if ((y < top + 2 || y >= top + 26 || x < 698 || x >= 942) && c !== edge)
              issues.push('broken border')
            if (x >= (combat ? 722 : 700) && [0x88ede0, 0xff9888, 0xffcc7a, 0xffad7a].includes(c)) {
              left = Math.min(left, x)
              right = Math.max(right, x)
            }
          }
        if (left !== (combat ? 722 : 704) || right !== 935) issues.push('ink ' + [left, right])
      }
      return { count: cards.length, issues }
    },
    { png: (await page.screenshot()).toString('base64'), combat }
  )
  expect(result).toEqual({ count: combat ? 2 : 1, issues: [] })
}

test('shared panel has even painted seams and aligned status rows through town, Party and exploration', async ({
  page,
}) => {
  await loadJourney(page, journey(3, 0, { name: 'Alexandra Stormwind', model: 'P72' }))
  await checkPanel(page)
  await button(page, 'Party').click()
  await checkPanel(page)
  await button(page, 'Back').click()
  await button(page, 'Leave Town').click()
  await expect(button(page, 'North')).toBeEnabled()
  await checkPanel(page)
})

test('combat cards align both role bars to the shared panel', async ({ page }) => {
  let j = visit(journey(0, 0), 8)
  while (j.battle && j.battle.next.title !== 'Your Turn') {
    const b = j.battle
    j = advance(j, { type: 'pick', index: b.next.options.indexOf(pick(b)) })
  }
  await loadJourney(page, j)
  await expect(button(page, 'Choose Target')).toBeVisible()
  await checkPanel(page, true)
})

test('Downtime owns focus and keeps scene commands above the fold', async ({ page }) => {
  await loadJourney(page, visit(journey(1, 0), 2))
  await expect(button(page, 'North')).toBeEnabled()
  await page.keyboard.press('m')
  await page.getByRole('button', { name: /^Downtime/ }).click()
  await expect(page.locator('.explore-panel')).toHaveAttribute('inert', '')
  const start = button(page, 'Begin Downtime Scene')
  await expect(start).toBeInViewport({ ratio: 1 })
  await start.tap()
  await expect(button(page, 'End Scene')).toBeInViewport({ ratio: 1 })
})

test.describe('landscape phone at 2× physical output', () => {
  test.use({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true })
  test('keeps the painted seams, button labels, and lettering on the native grid', async ({ page }) => {
    await loadJourney(page, journey(3, 0, { name: 'W'.repeat(20), model: 'P72' }))
    await checkPanel(page)
    await button(page, 'Leave Town').tap()
    await expect(button(page, 'North')).toBeEnabled()
    await checkPanel(page)
  })
})
