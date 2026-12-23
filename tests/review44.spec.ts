import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { journey, advance, encode, slot } from '../src/journey/journey.ts'
import { currentState, decodeState, stateVersion } from '../src/journey/direct.ts'
import { parseSave } from '../src/journey/saves.ts'
import { visit } from '../scripts/play-route.ts'
import { area } from '../src/world/travel.ts'
import { worldGrid } from '../src/exploration/valley.ts'
import { pass, step } from '../src/exploration/navigation.ts'

test.use({ viewport: { width: 1100, height: 650 }, hasTouch: true })
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const slotPrefix = stateVersion + '/'
function trail(count = 130) {
  const j = advance(journey(2654435769, 1), { type: 'explore', native: true })
  const g = worldGrid(area(j), j.world)
  const dir = step.findIndex((d) => pass(g, j.world.foot! + d) && pass(g, j.world.foot! + 2 * d))
  const turns = Array.from({ length: count }, (_, i) => ({
    type: 'stride',
    dir: i % 2 ? (dir + 2) % 4 : dir,
  }))
  return { raw: JSON.stringify({ ...JSON.parse(encode(j)), history: [...j.history, ...turns] }), dir }
}
async function importFile(p: Page, raw: string) {
  await button(p, 'Manage Saves').click()
  await p
    .locator('input[type=file]')
    .setInputFiles({ name: 'review.json', mimeType: 'application/json', buffer: Buffer.from(raw) })
  await expect(button(p, 'Export')).toBeVisible({ timeout: 20000 })
  await button(p, 'Back').click()
}
async function open(p: Page) {
  await button(p, 'Continue').click()
  await p.locator('.saves button').first().click()
  await expect(button(p, 'Menu')).toBeEnabled({ timeout: 20000 })
}
async function move(p: Page, dir: number, success = true) {
  // Activating the D-pad once avoids timing-dependent keyboard holds.
  await button(p, ['North', 'East', 'South', 'West'][dir]).press('Enter')
  await button(p, 'Menu').click()
  await expect(p.getByText(success ? 'Saved Locally' : 'Unable to Save', { exact: true })).toBeVisible()
}
async function exported(p: Page) {
  await button(p, 'Manage Saves').click()
  const wait = p.waitForEvent('download')
  await button(p, 'Export').click()
  const output = await readFile(await (await wait).path(), 'utf8')
  await button(p, 'Back').click()
  return output
}
async function inspect(p: Page, mode: 'read' | 'damage' | 'missing' | 'lost-header' = 'read') {
  return p.evaluate(
    async ({ mode, slotPrefix }) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const r = indexedDB.open('mutts-crawl', 1)
        r.onsuccess = () => resolve(r.result)
        r.onerror = () => reject(r.error)
      })
      try {
        return await new Promise<{ parts: number; bytes: number; stamp: string; body: string }>(
          (resolve, reject) => {
            const tx = db.transaction('runs', 'readwrite'),
              s = tx.objectStore('runs')
            const keys = s.getAllKeys(),
              values = s.getAll()
            let result = { parts: 0, bytes: 0, stamp: '', body: '' }
            values.onsuccess = () => {
              const key = keys.result.find((k) => String(k).startsWith(slotPrefix))
              if (!key) return
              const get = (k: IDBValidKey) => values.result[keys.result.indexOf(k)]
              const frame = JSON.parse(get(key))
              const body = 'state/' + frame.index + '/' + key
              result = {
                parts: keys.result.filter((k) => String(k).endsWith(String(key))).length,
                bytes: get(key).length,
                stamp: frame.revision,
                body: get(body),
              }
              if (mode === 'damage') s.put(get(body).replace('Rowan', 'Rogue'), body)
              if (mode === 'missing') s.delete(body)
              if (mode === 'lost-header') s.delete(key)
            }
            tx.oncomplete = () => resolve(result)
            tx.onabort = () => reject(tx.error)
          }
        )
      } finally {
        db.close()
      }
    },
    { mode, slotPrefix }
  )
}
test('Long Journey · convert, move offline, export current state, reopen, recover and remove', async ({
  page: p,
  context,
}) => {
  test.setTimeout(Math.max(90000, test.info().timeout))
  const { raw, dir } = trail(50000)
  const start = parseSave(raw)
  await p.goto('./')
  await importFile(p, raw)
  const initial = await inspect(p)
  expect(initial.parts).toBe(4)
  expect(JSON.parse(initial.body).version).toBe(stateVersion)
  expect(initial.body.length).toBeLessThan(raw.length / 10)
  expect(JSON.parse(initial.body).state.history).toBeUndefined()
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await p.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await p.reload()
  await open(p)
  await move(p, dir)
  const saved = await inspect(p)
  expect(saved.bytes).toBeLessThan(500)
  expect(saved.stamp).not.toBe(initial.stamp)
  await button(p, 'Return to Title').click()
  const actual = await exported(p)
  const first = advance(start, { type: 'stride', dir })
  expect(decodeState(actual)).toEqual(currentState(first))
  await p.reload()
  await open(p)
  await move(p, dir)
  await button(p, 'Return to Title').click()
  expect(decodeState(await exported(p))).toEqual(currentState(advance(first, { type: 'stride', dir })))
  await inspect(p, 'damage')
  await open(p)
  await button(p, 'Menu').click()
  await button(p, 'Return to Title').click()
  expect(decodeState(await exported(p))).toEqual(currentState(first))
  await open(p)
  await move(p, (dir + 2) % 4)
  await button(p, 'Return to Title').click()
  expect(decodeState(await exported(p))).toEqual(
    currentState(advance(first, { type: 'stride', dir: (dir + 2) % 4 }))
  )
  await inspect(p, 'missing')
  await open(p)
  await button(p, 'Menu').click()
  await button(p, 'Return to Title').click()
  expect(decodeState(await exported(p))).toEqual(currentState(first))
  await button(p, 'Manage Saves').click()
  p.once('dialog', (d) => d.accept())
  await button(p, 'Delete').click()
  await expect(p.getByText('No Journeys Saved')).toBeVisible()
  expect(
    await p.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve) => {
        const r = indexedDB.open('mutts-crawl')
        r.onsuccess = () => resolve(r.result)
      })
      const keys = await new Promise<IDBValidKey[]>((resolve) => {
        const r = db.transaction('runs').objectStore('runs').getAllKeys()
        r.onsuccess = () => resolve(r.result)
      })
      db.close()
      return keys.filter((k) => String(k).includes('journey-v'))
    })
  ).toEqual([])
})
test('Long Journey · interrupted autosave rolls back and the next committed state preserves every step', async ({
  page: p,
}) => {
  const { raw, dir } = trail()
  await p.goto('./')
  await importFile(p, raw)
  await open(p)
  const initial = await inspect(p)
  await p.evaluate((prefix) => {
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      const req = original.call(this, value, key)
      if (String(key).startsWith(prefix)) {
        IDBObjectStore.prototype.put = original
        this.transaction.abort()
      }
      return req
    }
  }, slotPrefix)
  await move(p, dir, false)
  expect((await inspect(p)).stamp).toBe(initial.stamp)
  await expect(button(p, 'Export Journey')).toBeVisible()
  await button(p, 'Back').click()
  await move(p, (dir + 2) % 4)
  await button(p, 'Return to Title').click()
  const expected = advance(advance(parseSave(raw), { type: 'stride', dir }), {
    type: 'stride',
    dir: (dir + 2) % 4,
  })
  expect(decodeState(await exported(p))).toEqual(currentState(expected))
})
test('Long Journey · two windows cannot overwrite each other', async ({ page: p, context }) => {
  const { raw, dir } = trail()
  await p.goto('./')
  await importFile(p, raw)
  const second = await context.newPage()
  await second.goto('./')
  await open(p)
  await open(second)
  await move(p, dir)
  await move(second, dir, false)
  await button(p, 'Return to Title').click()
  expect(decodeState(await exported(p))).toEqual(
    currentState(advance(parseSave(raw), { type: 'stride', dir }))
  )
})

test('Running out of room for the recovery copy still saves the Journey and permits a later retry', async ({
  page: p,
}) => {
  const { raw, dir } = trail()
  await p.goto('./')
  await p.evaluate(() => {
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      if (String(key).startsWith('previous/')) {
        IDBObjectStore.prototype.put = original
        throw new DOMException('No room for optional copy', 'QuotaExceededError')
      }
      return original.call(this, value, key)
    }
  })
  await importFile(p, raw)
  expect((await inspect(p, 'read')).parts).toBe(2)
  expect(decodeState(await exported(p))).toEqual(currentState(parseSave(raw)))
  await open(p)
  await move(p, dir)
  expect((await inspect(p)).parts).toBe(4)
  await button(p, 'Return to Title').click()
  expect(decodeState(await exported(p))).toEqual(
    currentState(advance(parseSave(raw), { type: 'stride', dir }))
  )
})

test('A v17 conversion either commits once or leaves the original readable and exportable', async ({
  page: p,
}) => {
  const { raw } = trail()
  await p.goto('./')
  await p.evaluate(
    async ({ key, raw }) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const r = indexedDB.open('mutts-crawl', 1)
        r.onupgradeneeded = () => r.result.createObjectStore('runs')
        r.onsuccess = () => resolve(r.result)
        r.onerror = () => reject(r.error)
      })
      await new Promise<void>((resolve, reject) => {
        const t = db.transaction('runs', 'readwrite')
        t.objectStore('runs').put(JSON.stringify({ time: 100, place: 'Overworld', raw }), key)
        t.oncomplete = () => resolve()
        t.onabort = () => reject(t.error)
      })
      db.close()
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (v, k) {
        const req = put.call(this, v, k)
        if (String(k).startsWith('state/')) {
          IDBObjectStore.prototype.put = put
          this.transaction.abort()
        }
        return req
      }
    },
    { key: slot + '/old', raw }
  )
  await button(p, 'Continue').click()
  await p.locator('.saves button').first().click()
  await expect(p.getByRole('alert')).toContainText('Could not open')
  await button(p, 'Back').click()
  expect(await exported(p)).toBe(raw)
  await open(p)
  await button(p, 'Menu').click()
  await button(p, 'Return to Title').click()
  const direct = await exported(p)
  expect(decodeState(direct)).toEqual(currentState(parseSave(raw)))
  await button(p, 'Manage Saves').click()
  await p.locator('input[type=file]').setInputFiles({
    name: 'damaged.json',
    mimeType: 'application/json',
    buffer: Buffer.from(direct.replace('Rowan', 'Rogue')),
  })
  await expect(p.getByRole('alert')).toContainText('Could not import')
  await expect(button(p, 'Export')).toHaveCount(1)
  await p
    .locator('input[type=file]')
    .setInputFiles({ name: 'fresh.json', mimeType: 'application/json', buffer: Buffer.from(direct) })
  await expect(button(p, 'Export')).toHaveCount(2)
  await button(p, 'Back').click()
  await open(p)
})

test('Continue finds a surviving recovery copy even if its main listing was lost', async ({
  page: p,
}) => {
  const { raw, dir } = trail()
  await p.goto('./')
  await importFile(p, raw)
  await open(p)
  await move(p, dir)
  await button(p, 'Return to Title').click()
  await inspect(p, 'lost-header')
  await p.reload()
  const initial = parseSave(raw)
  expect(decodeState(await exported(p))).toEqual(currentState(initial))
  await open(p)
  await move(p, dir)
  await button(p, 'Return to Title').click()
  expect((await inspect(p)).parts).toBe(4)
  expect(decodeState(await exported(p))).toEqual(currentState(advance(initial, { type: 'stride', dir })))
})

test('Dungeon autosave keeps the live patrol clock and positions across idle ticks', async ({
  page: p,
}) => {
  const j = visit(journey(32, 0), 16)
  await p.goto('./')
  await importFile(p, encode(j))
  await p.bringToFront()
  await open(p)
  const before = (await inspect(p)).stamp
  await expect.poll(async () => (await inspect(p)).stamp, { timeout: 10000 }).not.toBe(before)
  await button(p, 'Menu').click()
  await expect(p.getByText('Saved Locally', { exact: true })).toBeVisible()
  await button(p, 'Return to Title').click()
  await p.reload()
  const actual = decodeState(await exported(p))
  const count = actual.dungeon!.floors[0].clock - j.dungeon!.floors[0].clock
  expect(count).toBeGreaterThan(0)
  expect(actual).toEqual(currentState(advance(j, { type: 'wait', count })))
})
