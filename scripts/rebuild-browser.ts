import { clearGuard } from './belfry.ts'
// Exercise travel, touch and saves on the same build that goes to Pages.
import { preview } from 'vite'
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { advance, encode, slot, type Journey } from '../src/journey/journey.ts'
import { valleyJourney as journey } from './valley-fixture.ts'
import { visit, use, approach } from './play-route.ts'
import { dungeonGrid, step, paths, px, py } from '../src/exploration/navigation.ts'

const server = await preview({
  preview: { host: '127.0.0.1', port: 4199, strictPort: true },
})
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--no-sandbox'],
})
const errors: string[] = []
try {
  const url = server.resolvedUrls!.local[0]
  // A native-size window on a touch desktop. The screen defaults to the
  // viewport in Playwright, which would make this look like a small phone.
  const page = await browser.newPage({
    viewport: { width: 960, height: 540 },
    screen: { width: 1920, height: 1080 },
    hasTouch: true,
  })
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text())
  })
  page.on('dialog', async (d) => {
    errors.push(d.message())
    await d.dismiss()
  })
  page.on('response', (r) => {
    if (!r.ok() && r.status() >= 400 && !r.url().endsWith('favicon.ico')) {
      console.error('Request failed', r.url())
      errors.push(r.url())
    }
  })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const snap = async (name: string) => {
    if (process.env.CAPTURES) await page.screenshot({ path: process.env.CAPTURES + '/' + name + '.png' })
  }
  async function ready() {
    await page.locator('.explore-field canvas').waitFor()
    await page.locator('.explore-field [role=status]').waitFor({ state: 'hidden' })
    const visible = await page.locator('.explore-field canvas').evaluate((c: HTMLCanvasElement) => {
      const a = c.getContext('2d')!.getImageData(0, 0, 680, 540).data
      let blank = 0
      for (let i = 3; i < a.length; i += 4) if (a[i] !== 255) blank++
      return blank
    })
    assert.equal(visible, 0)
  }
  async function reopen() {
    await page.reload()
    await button('Continue').click()
    await page.locator('.saves button').first().click()
  }
  async function resume(j: Journey) {
    await page.evaluate(
      async ([key, state]) => {
        const db = await new Promise<IDBDatabase>((ok) => {
          const r = indexedDB.open('mutts-crawl', 1)
          r.onsuccess = () => ok(r.result)
        })
        await new Promise<void>((ok) => {
          const tx = db.transaction('runs', 'readwrite')
          tx.objectStore('runs').put(state, key)
          tx.oncomplete = () => ok()
        })
        db.close()
      },
      [slot + '/test', JSON.stringify({ time: Date.now() + 100000, place: 'Testing', raw: encode(j) })]
    )
    await reopen()
    await ready()
  }
  await page.goto(url)
  await button('New Journey').waitFor()
  await snap('title')
  await button('New Journey').click()
  await snap('gallery')
  await button('Rolled Builds').click()
  await snap('builds')
  await button('Choose Build').first().click()
  await snap('begin')
  await button('Begin Journey').click()
  await page.waitForTimeout(170)
  await snap('town')
  for (const name of ['Party', 'Rest', 'Market', 'Fusion', 'Flaws', 'Menu']) {
    await button(name).click()
    await page.waitForTimeout(80)
    await snap(name)
    await button('Back').click()
  }
  await button('Leave Town').click()
  await ready()
  await snap('hills')
  const canvas = page.locator('.explore-field canvas')
  const image = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL())
  const before = await image()
  // A map chunk can await its worker with the same intermediate frame
  // repeated. Wait for the actual displacement before reversing the route.
  const patch = (dx: number, dy: number) =>
    canvas.evaluate(
      (c: HTMLCanvasElement, [dx, dy]) => {
        const ctx = c.getContext('2d')!
        return new Uint32Array(ctx.getImageData(100 + dx, 100 + dy, 80, 64).data.buffer).join(',')
      },
      [dx, dy]
    )
  const origin = await patch(0, 0)
  async function reached(dx: number, dy: number, message: string) {
    const until = Date.now() + 5000
    while (Date.now() < until) {
      if (dx || dy ? (await patch(dx, dy)) === origin : (await image()) === before) return
      await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))
    }
    assert.fail(message)
  }
  await page.keyboard.press('ArrowDown')
  await reached(0, -8, 'First arrow should move one step')
  await page.keyboard.press('ArrowUp')
  await reached(0, 0, 'Return to identical world pixels')
  // Return facing east so that even the asymmetric player pixels match.
  await canvas.tap({ position: { x: 276, y: 316 } })
  await reached(64, 0, 'Tap on open ground follows all eight steps')
  await canvas.tap({ position: { x: 404, y: 316 } })
  await reached(0, 0, 'Reverse tap returns the exact same scene')
  await page.keyboard.press('m')
  await page.getByRole('dialog').waitFor()
  const overview = page.locator('canvas[aria-label="Overworld map"]')
  assert.equal(await overview.getAttribute('width'), '384')
  assert.equal(await overview.getAttribute('height'), '256')
  await page.keyboard.press('Space')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  assert.equal(await page.evaluate(() => !!document.fullscreenElement), false, 'Windowed touch desktop')
  await page.setViewportSize({ width: 540, height: 960 })
  await page.getByText(/rotate your device/i).waitFor()
  await page.keyboard.press('ArrowDown')
  await page.setViewportSize({ width: 960, height: 540 })
  await ready()
  assert.ok(before === (await image()), 'No input in portrait')
  await button('South').tap()
  await page.waitForTimeout(150)
  assert.ok(before !== (await image()), 'Touch control')
  console.log('New Journey, focus, pixel return, Space, portrait pause and touch passed.')
  for (const [seed, index, name] of [
    [1, 2, 'belfry'],
    [3, 2, 'moon'],
    [0, 3, 'kiln'],
  ] as const) {
    const j = approach(advance(journey(seed, 0), { type: 'explore', native: true }), index)
    await resume(j)
    await snap(name + '-entrance')
    await page.keyboard.press('Space')
    await button('Enter').click()
    await page.locator('canvas[aria-label*="' + (index === 3 ? 'Kiln' : 'Belfry') + '"]').waitFor()
    await ready()
    await snap(name)
    await page.keyboard.press('ArrowUp')
    await page.waitForTimeout(180)
    await reopen()
    await ready()
    await page.keyboard.press('Space')
    await button('Return to Town').click()
    await button('Leave Town').waitFor()
    console.log(name, 'entrance, reload, keyboard interaction and return passed.')
  }
  for (const [seed, index] of [
    [1, 2],
    [3, 2],
    [0, 3],
    [7, 3],
  ]) {
    const start = visit(journey(seed, index === 3 && seed === 0 ? 2 : 0), index)
    const j = use(start, 3)
    const g = dungeonGrid(j.dungeon!)
    const origin = j.dungeon!.foot!
    const { prev } = paths(g, origin)
    for (const side of ['upper', 'lower']) {
      let dest = origin
      for (let n = 0; n < prev.length; n++)
        if (
          prev[n] &&
          (side === 'upper'
            ? py(n) < py(dest)
            : py(n) > py(dest) || (py(n) === py(dest) && px(n) > px(dest)))
        )
          dest = n
      const route = paths(g, origin, (n) => n === dest).route
      let moved = j
      for (const n of route)
        moved = advance(moved, { type: 'walk', dir: step.indexOf(n - moved.dungeon!.foot!) })
      await resume(moved)
      if ((index === 3 && seed === 7) || (index === 2 && seed === 3))
        await snap((index === 3 ? 'kiln' : 'moon') + '-' + side)
      console.log('Camera bounds', seed, side, px(dest), py(dest))
    }
    if (index === 3 && seed === 0) {
      await resume(approach(start, 3))
      await page.keyboard.press('Space')
      await page
        .getByRole('dialog')
        .getByText(/Treasure passage open/)
        .waitFor()
      await page.keyboard.press('Space')
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
      await resume(approach(j, 4))
      await page.keyboard.press('Space')
      await page.getByRole('dialog').waitFor()
      await page.keyboard.press('Space')
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
      await snap('open-chest')
      const after = use(j, 4)
      await resume(approach(clearGuard(use(after, 2)), 1))
      await page.keyboard.press('Space')
      await page
        .getByRole('dialog')
        .getByText(/complete/i)
        .waitFor()
      await page.keyboard.press('Space')
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
      await button('Town Lift').waitFor()
      await button('Menu').click()
      await page.getByText('Saved Locally').waitFor()
      await reopen()
      await ready()
      console.log(
        'Restored site',
        await page.locator('.explore-panel button').nth(1).getAttribute('aria-label')
      )
      await button('Town Lift').click()
      await button('Return to Town').click()
      await page.locator('.desk h2').getByText('Training').waitFor()
      console.log('Wheel, chest, objective, saved lift and training passed.')
    }
  }
  const phone = await browser.newPage({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  })
  phone.on('pageerror', (e) => errors.push(e.message))
  await phone.goto(url)
  const tap = async (name: string) => phone.getByRole('button', { name, exact: true }).tap()
  await tap('New Journey')
  await phone.waitForFunction(() => document.fullscreenElement === document.documentElement)
  await tap('Rolled Builds')
  await phone.getByRole('button', { name: 'Choose Build' }).first().tap()
  await tap('Begin Journey')
  await tap('Leave Town')
  await phone.locator('.explore-field canvas').waitFor()
  await phone.locator('.explore-field [role=status]').waitFor({ state: 'hidden' })
  const physical = await phone
    .locator('.game-window')
    .evaluate((el) => [
      el.getBoundingClientRect().width * devicePixelRatio,
      el.getBoundingClientRect().height * devicePixelRatio,
    ])
  assert.deepEqual(physical, [1920, 1080])
  if (process.env.CAPTURES)
    await phone.screenshot({ path: process.env.CAPTURES + '/phone.png', scale: 'css' })
  await tap('Menu')
  await tap('Return to Title')
  await tap('Manage Saves')
  const [download] = await Promise.all([phone.waitForEvent('download'), tap('Export')])
  phone.on('dialog', async (d) => {
    if (d.type() !== 'confirm') errors.push(d.message())
    await d.accept()
  })
  await phone.locator('input[type=file]').setInputFiles(await download.path())
  await phone.locator('.saves section').nth(1).waitFor()
  await phone.getByRole('button', { name: 'Delete' }).last().tap()
  await phone.locator('.saves section').nth(1).waitFor({ state: 'hidden' })
  await tap('Back')
  await tap('Continue')
  await phone.locator('.saves button').tap()
  await phone.locator('.explore-field canvas').waitFor()
  await phone.close()
  console.log('Phone landscape integer scale, native touch, export and import passed.')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
