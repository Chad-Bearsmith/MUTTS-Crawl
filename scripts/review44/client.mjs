// Compare a release-format local save with subsequent offline loads of the
// same Journey. The game reads and exports the results through its normal UI.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { advance, encode, readReplay, slot } from '../../src/journey/journey.ts'
import { currentState, decodeState, encodeState } from '../../src/journey/direct.ts'
import { parseSave } from '../../src/journey/saves.ts'
import { area } from '../../src/world/travel.ts'
import { worldGrid } from '../../src/exploration/valley.ts'
import { paths, step } from '../../src/exploration/navigation.ts'
const read = (file) => readFileSync(join(process.argv[2], file), 'utf8')
const limit = JSON.parse(read('limit.json'))
const past = advance(parseSave(limit.raw), { type: 'stride', dir: limit.dir })
assert.equal(readReplay(encode(past)).ticks, 500001)
// Reach the same overworld location with none of the repeated walks.
function direct() {
  const data = JSON.parse(limit.raw)
  let j = parseSave(JSON.stringify({ ...data, history: data.history.slice(0, 1) }))
  const route = paths(worldGrid(area(j), j.world), j.world.foot, (p) => p === past.world.foot).route
  for (const tile of route) j = advance(j, { type: 'stride', dir: step.indexOf(tile - j.world.foot) })
  assert.equal(j.world.foot, past.world.foot)
  return encode(j)
}
const server = await preview({
  configFile: false,
  root: process.cwd(),
  base: '/MUTTS-Crawl/',
  preview: { host: '127.0.0.1', port: 4284, strictPort: true },
})
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
async function run(mobile, file) {
  const page = await browser.newPage({
    isMobile: mobile,
    hasTouch: mobile,
    acceptDownloads: true,
    viewport: mobile ? { width: 854, height: 390 } : { width: 1100, height: 650 },
    deviceScaleFactor: mobile ? 2 : 1,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(60000)
  const profile = mobile ? 'touch' : 'desktop'
  const button = (name) => page.getByRole('button', { name, exact: true })
  const press = (b) => (mobile ? b.tap() : b.click())
  const click = (name) => press(button(name))
  const travel = file === 'limit' || file === 'short'
  const raw = file === 'short' ? direct() : travel ? encode(past) : read(file)
  const original = currentState(parseSave(raw))
  const key = slot + '/review44'
  try {
    await page.goto(server.resolvedUrls.local[0])
    await page.evaluate(
      async ({ key, raw, travel }) => {
        await navigator.serviceWorker.ready
        const d = await new Promise((resolve, reject) => {
          const r = indexedDB.open('mutts-crawl', 1)
          r.onupgradeneeded = () => r.result.createObjectStore('runs')
          r.onerror = () => reject(r.error)
          r.onsuccess = () => resolve(r.result)
        })
        await new Promise((resolve, reject) => {
          const t = d.transaction('runs', 'readwrite')
          t.objectStore('runs').put(
            JSON.stringify({ time: Date.now(), place: travel ? 'Overworld' : 'Town', raw }),
            key
          )
          t.oncomplete = () => resolve()
          t.onabort = () => reject(t.error)
        })
        d.close()
      },
      { key, raw, travel }
    )
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await page.context().setOffline(true)
    let captured = false
    const view = []
    async function resume() {
      await page.reload()
      await click('Continue')
      const select = page.locator('.saves button').first()
      await select.waitFor()
      const start = performance.now()
      await press(select)
      if (process.env.SHOW_OPENING && !travel && !captured) {
        captured = true
        await page.getByRole('status').filter({ hasText: 'Opening Journey' }).waitFor()
        await page.screenshot({ path: join(process.env.SHOW_OPENING, profile + '-opening.png') })
      }
      if (travel) {
        await page.locator('.explore-field canvas').waitFor()
        view.push(Math.round(performance.now() - start))
        await page.locator('button[aria-label=Menu]:enabled').waitFor()
      } else await button('Market').waitFor()
      return Math.round(performance.now() - start)
    }
    async function checkExport(expected) {
      await click('Menu')
      await page.getByText('Saved Locally', { exact: true }).waitFor()
      await click('Return to Title')
      await click('Manage Saves')
      const wait = page.waitForEvent('download')
      await click('Export')
      const text = readFileSync(await (await wait).path(), 'utf8')
      assert.deepEqual(decodeState(text), expected, 'UI export changed the saved state')
      assert.ok(encodeState(decodeState(text)) === text)
      await click('Back')
    }
    const first = await resume()
    await checkExport(original)
    const warm = []
    for (let k = 0; k < 3; k++) warm.push(await resume())
    if (process.env.CAPTURES)
      await page.screenshot({ path: join(process.env.CAPTURES, profile + '-' + file + '.png') })
    if (file === 'limit') {
      const dir = (limit.dir + 2) % 4
      await button(['North', 'East', 'South', 'West'][dir]).press('Enter')
      const expected = encode(advance(past, { type: 'stride', dir }))
      assert.equal(readReplay(expected).ticks, 500002)
      await checkExport(currentState(parseSave(expected)))
      await resume()
      await checkExport(currentState(parseSave(expected)))
    } else await checkExport(original)
    assert.deepEqual(errors, [])
    console.log(
      JSON.stringify({
        file,
        profile,
        steps: readReplay(raw).ticks,
        bytes: Buffer.byteLength(encodeState(original)),
        view,
        first,
        warm,
        median: warm.toSorted((a, b) => a - b)[1],
        offline: true,
        exported: true,
      })
    )
  } finally {
    await page.context().close()
  }
}
try {
  for (const file of process.argv.length > 3
    ? process.argv.slice(3)
    : ['short', 'limit', '1-treasure.save', '0-treasure.long']) {
    for (const mobile of [false, true]) await run(mobile, file)
  }
} finally {
  await browser.close()
  await server.close()
}
