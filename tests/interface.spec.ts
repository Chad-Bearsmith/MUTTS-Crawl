import { expect, test, type Page } from '@playwright/test'
import { currentState, decodeState, stateVersion } from '../src/journey/direct.ts'
import { advance, singleTagGenerator, encode, townStock, type Journey } from '../src/journey/journey.ts'
import { valleyJourney as journey } from '../scripts/valley-fixture.ts'
import { approach, use, visit } from '../scripts/play-route.ts'
import { stock } from '../src/journey/goods.ts'
import { pick } from '../scripts/policy.ts'
import { clearBelfry } from '../scripts/belfry.ts'
import { here } from '../src/dungeon/explore.ts'
import { finished } from '../src/rules/combat.ts'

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

test('Flee · keyboard cancel, touch confirm, dungeon loss and saved town return', async ({ page }) => {
  const looted = use(visit(journey(0, 0), 2), 5)
  const j = advance(approach(looted, 0, true), { type: 'engage', index: 0 })
  await loadJourney(page, j)
  await expect(button(page, 'Deploy')).toBeVisible()
  await page.keyboard.press('Escape')
  const menu = page.getByRole('dialog', { name: 'Journey Menu' })
  await expect(menu).toBeVisible()
  await expect(menu).toContainText('Mist')
  expect(await menu.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0)
  await button(page, 'Flee').press('Enter')
  const prompt = page.getByRole('dialog', { name: 'Flee Combat?' })
  await expect(prompt).toContainText('Bellwater')
  await expect(prompt).toContainText('7 unbanked Wealth')
  await expect(prompt).toContainText('ends your dungeon visit')
  await button(page, 'Cancel').press('Enter')
  await expect(button(page, 'Deploy')).toBeVisible()
  await button(page, 'Menu').tap()
  await menu.getByRole('button', { name: 'Flee' }).tap()
  await prompt.getByRole('button', { name: 'Flee' }).tap()
  await expect(button(page, 'Leave Town')).toBeEnabled()
  await expect(page.getByRole('status')).toContainText('Lost 7 Wealth')
  await button(page, 'Menu').tap()
  await expect(button(page, 'Return to Title')).toBeEnabled()
  await page.reload()
  await button(page, 'Continue').tap()
  await page.locator('.saves button').tap()
  await expect(button(page, 'Leave Town')).toBeEnabled()
  await expect(page.locator('.group-play')).toHaveCount(0)
})

test('Earlier combat choices stay out of Continue and the original file remains exportable', async ({
  page,
}) => {
  const raw = JSON.stringify({ ...JSON.parse(encode(journey(0, 0))), version: 'journey-v15' })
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
            'journey-v15/old'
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

test('Crossing centers the lettering over the menu at native and double scale', async ({ page }) => {
  await page.goto('./')
  const title = page.getByRole('img', { name: 'MUTTS Crawl', exact: true })
  await expect(title).toBeVisible()
  for (const scale of [1, 2]) {
    await page.setViewportSize({ width: 960 * scale, height: 540 * scale })
    await expect.poll(async () => (await title.boundingBox())?.width).toBe(638 * scale)
    const logo = (await title.boundingBox())!
    const menu = (await page.locator('.crossing nav').boundingBox())!
    // Title.png has 500 columns of type, then a gap and the star at x=526.
    expect(logo.x + 250 * scale).toBe(menu.x + menu.width / 2)
    expect(logo.x + logo.width).toBeLessThanOrEqual(960 * scale)
    expect(logo.y + logo.height).toBeLessThanOrEqual(menu.y)
  }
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
  expect(decodeState(Buffer.concat(data).toString())).toEqual(currentState(stopped))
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
  test('Market · inspect adaptive equipment and buy the displayed tonic by touch', async ({ page }) => {
    const start = journey(0, 0)
    const list = townStock(start)
    await loadJourney(page, start)
    await button(page, 'Market').tap()
    await expect(page.locator('.desk h3').first()).toContainText('Restock on Dungeon Clear')
    const desk = page.locator('.desk')
    for (const { skill } of list) await expect(desk).toContainText(skill.name)
    if (process.env.CAPTURES) await page.screenshot({ path: process.env.CAPTURES + '/market.png' })
    const tonic = list[1]
    const buy = desk.getByRole('button', { name: 'Buy ' + tonic.skill.name + ' · ' + tonic.price + '¤' })
    await expect(buy).toBeEnabled()
    expect(await desk.locator('.scroll').evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
    await buy.tap()
    await expect(desk).toContainText('Sold')
    await expect(desk).toContainText('Owned Equipment')
  })
})

// Build Review 10. Import real decision logs, then use only normal controls.
function afterVictory(seed: number, choice: Journey['choice'], current = false) {
  // Recorded 0.8.11 purchases and decisions use the original Journey generator.
  let j = visit(journey(seed, choice, undefined, current ? undefined : true), 8)
  while (!finished(j.battle!.combat)) {
    const b = j.battle!
    j = advance(j, { type: 'pick', index: b.next.options.indexOf(pick(b)) })
  }
  return advance(j, { type: 'finish' })
}
test('Rewards · choose the alternate funded Tag, then keep the Skill name', async ({ page }) => {
  await loadJourney(page, afterVictory(11, 0))
  const desk = page.locator('.desk')
  await expect(desk).toContainText('Drink Deep')
  await button(page, 'Reduce Fire').tap()
  await expect(desk).toContainText('Deep Roots')
  await expect(desk).toContainText('+5 BP included')
  await expect(desk).not.toContainText('Drink Deep')
  await expect(desk).toContainText('105 BP')
  expect(await desk.locator('.scroll').evaluate((e) => e.scrollHeight - e.clientHeight)).toBe(0)
  if (process.env.CAPTURES) await page.screenshot({ path: process.env.CAPTURES + '/tag.png' })
  await button(page, 'Accept Reward').tap()
  await expect(desk).toContainText('Gained [Reduce Fire]')
  await button(page, 'Keep Deep Roots').tap()
  await expect(desk).toHaveCount(0)
})
test('Rewards · preview owners, choose an Independent and keep the prize on reload', async ({
  page,
}) => {
  const j = afterVictory(196, 2)
  const prize = j.alternatives![0]
  await loadJourney(page, j)
  const desk = page.locator('.desk')
  await expect(desk).toContainText('Mist Mantle')
  if (process.env.CAPTURES) await page.screenshot({ path: process.env.CAPTURES + '/player.png' })
  await button(page, 'Latch · Independent').tap()
  await expect(desk).toContainText(prize.skill.name)
  await expect(desk).not.toContainText('Mist Mantle')
  const choices = desk.getByRole('group', { name: 'Choose one Reward' }).getByRole('button')
  await expect(choices).toHaveCount(2)
  await choices.last().tap()
  await expect(choices.last()).toHaveAttribute('aria-pressed', 'true')
  await expect(desk.locator('.skill-label').first()).not.toContainText(prize.skill.name)
  if (process.env.CAPTURES) await page.screenshot({ path: process.env.CAPTURES + '/alternate.png' })
  await choices.first().tap()
  expect(await desk.locator('.scroll').evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
  if (process.env.CAPTURES) await page.screenshot({ path: process.env.CAPTURES + '/companion.png' })
  await button(page, 'Give to Latch').tap()
  await expect(desk).toHaveCount(0)
  await button(page, 'Menu').tap()
  await expect(page.getByText('Saved Locally', { exact: true })).toBeAttached()
  await page.reload()
  await button(page, 'Continue').tap()
  await page.locator('.saves button').first().tap()
  await expect(page.locator('.explore-field canvas')).toBeVisible()
  await expect(desk).toHaveCount(0)
})
test('Fusion · a 0.8.14 Journey can preview, decline or take Unlucky', async ({ page }) => {
  const j = advance(journey(12, 0, undefined, undefined, singleTagGenerator), {
    type: 'fuse',
    primary: { name: 'Ride the Swell' },
    secondary: { name: 'Frozen Eddy' },
  })
  await loadJourney(page, j)
  const desk = page.locator('.desk')
  const list = desk.locator('.growth-list')
  const keep = list.getByRole('button', { name: /No Addition/ })
  const unlucky = list.getByRole('button', { name: /Unlucky/ })
  await expect(keep).toContainText('Total 85')
  await expect(unlucky).toContainText('Total 100')
  await unlucky.tap()
  await expect(unlucky).toHaveAttribute('aria-pressed', 'true')
  await keep.tap()
  await expect(keep).toHaveAttribute('aria-pressed', 'true')
  await unlucky.tap()
  await button(page, 'Confirm +25 BP').tap()
  await expect(desk).toContainText('Gained [Unlucky]')
  await button(page, 'Keep Ride the Swell').tap()
  await expect(list).toHaveCount(0)
})

test('Improvement · disclose the exchange, remove it and keep the BP', async ({ page }) => {
  const skill = { name: 'Flicker' }
  let returned = journey(58, 0, undefined, true)
  for (let i = 0; i < 2; i++) returned = use(visit(returned, 3), 0)
  const j = advance(advance(clearBelfry(visit(returned, 3)), { type: 'training', train: [skill] }), {
    type: 'improve',
    skill,
  })
  await loadJourney(page, j)
  const desk = page.locator('.desk')
  const list = desk.locator('.growth-list')
  await expect(list.getByRole('button')).toHaveCount(4)
  await expect(list).toContainText('Threshold 210')
  await list.getByRole('button', { name: /Detached.*Autonomous 1/ }).tap()
  await expect(desk).toContainText('200 → 10')
  await expect(button(page, 'Confirm Exchange')).toBeEnabled()
  if (process.env.CAPTURES) await page.screenshot({ path: process.env.CAPTURES + '/tradeoff.png' })
  await list.getByRole('button', { name: /Detached.*Reset/ }).press('Enter')
  await expect(button(page, 'Confirm Exchange')).toBeEnabled()
  await expect(desk).toContainText('200 → 135')
  expect(await desk.locator('.scroll').evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
  if (process.env.CAPTURES) await page.screenshot({ path: process.env.CAPTURES + '/upgrade.png' })
  await list.getByRole('button', { name: /No Addition/ }).tap()
  await expect(desk.getByRole('combobox')).toBeEnabled()
  await expect(desk).toContainText('200 → 210')
  await button(page, 'Confirm +2 BP').tap()
  await expect(list).toHaveCount(0)
})

test('Ferry Trader · the displayed stock matches the current party and purchase slots', async ({
  page,
}) => {
  const j = visit(journey(0, 0), 2)
  const sites = here(j.dungeon!).sites
  const index = sites.findIndex((a) => a.kind === 'merchant')
  const at = approach(j, index)
  const list = stock(sites[index].seed, 0, false, at.party)
  expect(list[2].skill.name).not.toEqual(stock(sites[index].seed, 0)[2].skill.name)
  await loadJourney(page, at)
  await button(page, 'Ferry Trader').click()
  const dialog = page.getByRole('dialog')
  for (const { skill } of list) await expect(dialog).toContainText(skill.name)
  await dialog
    .getByRole('button', { name: /^Buy ·/ })
    .nth(1)
    .click()
  await expect(dialog).toHaveCount(0)
  await button(page, 'Ferry Trader').click()
  await expect(dialog.locator('.service').nth(1)).toContainText('Sold')
  await expect(dialog.locator('.service').nth(2)).toContainText(list[2].skill.name)
})

test('Improvement · preview a repeatable guard without concealing its remaining Cooldown', async ({
  page,
}) => {
  const skill = { name: 'Change Tack' }
  const j = advance(
    advance(clearBelfry(visit(journey(50, 0, undefined, true), 2)), {
      type: 'training',
      train: [skill],
    }),
    {
      type: 'improve',
      skill,
    }
  )
  await loadJourney(page, j)
  const desk = page.locator('.desk')
  const list = desk.locator('.growth-list')
  await expect(list.getByRole('button')).toHaveCount(4)
  const exchange = list.getByRole('button', { name: /1 Free.*Innate/ })
  await exchange.tap()
  await expect(desk).toContainText('Lose [1 Free] · Gain [Innate]')
  await expect(desk).toContainText('Cooldown still applies.')
  await expect(button(page, 'Confirm Exchange')).toBeEnabled()
  await expect(desk.getByRole('combobox')).toHaveCount(0)
  expect(await desk.locator('.scroll').evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
  if (process.env.CAPTURES) await page.screenshot({ path: process.env.CAPTURES + '/innate.png' })
  await list.getByRole('button', { name: /No Addition/ }).press('Enter')
  await expect(desk).not.toContainText('Cooldown still applies.')
  await exchange.press('Enter')
  await button(page, 'Confirm Exchange').tap()
  await expect(list).toHaveCount(0)
})

test.describe('mobile browser without fullscreen or orientation APIs', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true })
  test('landscape battle, dialog, buttons and facing work in a portrait viewport', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(document, 'fullscreenEnabled', { value: false })
      Object.defineProperty(screen.orientation, 'lock', { value: () => Promise.reject() })
    })
    let j = visit(journey(22, 1, undefined, true), 8)
    for (let i = 0; i < 100 && j.battle?.next.options.length; i++) {
      const b = j.battle
      const [hero, enemy] = b.combat.state.field
      if (
        hero.zone > enemy.zone &&
        enemy.zone &&
        b.next.options.some((o) => o.skill?.labels.includes('Defend'))
      )
        break
      j = advance(j, { type: 'pick', index: b.next.options.indexOf(pick(b)) })
    }
    await loadJourney(page, j)
    await expect(page.locator('.fighter .ally img')).toHaveCSS('transform', 'matrix(-1, 0, 0, 1, 0, 0)')
    await expect(page.locator('.fighter .enemy img').first()).toHaveCSS('transform', 'none')
    await button(page, 'Battle Log').tap()
    await expect(page.getByRole('dialog')).toBeInViewport({ ratio: 1 })
    await button(page, 'Close').tap()
    await button(page, 'Menu').tap()
    await expect(page.getByRole('dialog', { name: 'Journey Menu' })).toBeInViewport({ ratio: 1 })
    await button(page, 'Close').tap()
    await expect(button(page, 'Battle Log')).toBeVisible()
  })
})

function beforeRootling() {
  let j = visit(journey(2, 2, undefined, true), 8)
  for (let i = 0; i < 60; i++) {
    const b = j.battle!
    const o = pick(b)
    const next = advance(j, { type: 'pick', index: b.next.options.indexOf(o) })
    if (next.battle?.next.title === 'Reaction') {
      expect(o.cmd.type).toBe('end')
      return j
    }
    j = next
  }
  throw Error('Missing Rootling opening')
}

test.describe('Combat Preview 02', () => {
  test.use({ reducedMotion: 'reduce' })
  test('results pause at each actual event, restore in order and keep future actions out of the log', async ({
    page,
  }) => {
    await loadJourney(page, beforeRootling())
    const panel = page.locator('aside .feedback')
    const fit = async () => {
      expect(
        await panel
          .locator('.account')
          .evaluate((el) => [el.scrollHeight - el.clientHeight, el.scrollWidth - el.clientWidth])
      ).toEqual([0, 0])
    }
    await button(page, 'End Turn').tap()
    await expect(panel).toContainText('18 Acid Damage')
    await expect(panel).toContainText('[Amplify Acid] 4')
    await expect(panel).toContainText('Boons inactive')
    await fit()
    await button(page, 'Battle Log').tap()
    const log = page.getByRole('log')
    await expect(log).not.toContainText('Vitriol Jet')
    await page.locator('summary[aria-label="Rolls for Boil Over"]').click()
    await expect(log.getByText('Roll 46', { exact: true })).toBeVisible()
    await button(page, 'Close').tap()
    await button(page, 'Continue').tap()
    await expect(panel).toContainText('59 Acid Damage')
    await expect(panel).toContainText('18 / 235')
    await expect(panel).toContainText('77 / 235')
    await expect(panel).toContainText('[Defend] · Total 82')
    await fit()
    await panel.locator('.inspect-response').click()
    await expect(page.getByRole('dialog', { name: 'Skill Details' })).toContainText('Fold the Wings')
    await button(page, 'Close').click()
    await button(page, 'Defend · Free').click()
    await expect(panel).toContainText('Damage 59 → 5')
    await expect(panel).toContainText('23 / 235')
    await page.keyboard.press('Space')
    await expect(panel).toContainText('77 / 235')
    await expect(panel).toContainText('[Fortune Defend] 15')
    await fit()
    await button(page, 'Menu').tap()
    await expect(page.getByText('Saved Locally', { exact: true })).toBeVisible()
    await page.reload()
    await button(page, 'Continue').click()
    await page.locator('.saves button').click()
    await expect(panel).toContainText('77 / 235')
    await button(page, 'Battle Log').click()
    await expect(log).not.toContainText('106 / 235')
    await expect(log).toContainText('Damage 59 → 5')
    await button(page, 'Close').click()
    await button(page, 'Continue').click()
    await expect(panel).toContainText('106 / 235')
    await button(page, 'Continue').click()
    await button(page, 'Turn Results').click()
    const recap = page.getByRole('dialog', { name: 'Turn Results' })
    await expect(recap).toContainText('5 AP')
    await expect(recap).toContainText('0 → 106')
    await expect(recap.locator('.recap')).toHaveCount(4)
    expect(await recap.locator('.account').evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0)
    await button(page, 'Close').click()
    await expect(button(page, 'End Turn')).toBeVisible()
  })
  test('Settings can end a pause, saves the choice and preserves decisions, defeat and the summary', async ({
    page,
  }) => {
    await loadJourney(page, beforeRootling())
    await button(page, 'End Turn').click()
    await expect(button(page, 'Continue')).toBeVisible()
    await button(page, 'Menu').click()
    await button(page, 'Settings').click()
    const each = button(page, 'Confirm Each Result')
    await expect(each).toHaveAttribute('aria-pressed', 'true')
    await each.click()
    await expect(each).toHaveAttribute('aria-pressed', 'false')
    await button(page, 'Back').click()
    await expect(page.getByText('Saved Locally', { exact: true })).toBeVisible()
    await button(page, 'Back').click()
    await expect(button(page, 'Pass')).toBeVisible()
    await page.reload()
    await button(page, 'Settings').click()
    await expect(each).toHaveAttribute('aria-pressed', 'false')
    await button(page, 'Back').click()
    await button(page, 'Continue').click()
    await page.locator('.saves button').click()
    for (const value of [18, 77, 116]) {
      await expect(page.locator('.feedback .readout')).toContainText(value + ' / 235')
      await button(page, 'Pass').click()
    }
    // At 170 damage the 47 Health character now gets another turn.
    await button(page, 'End Turn').click()
    await expect(page.locator('.feedback .readout')).toContainText('170 / 235')
    await button(page, 'Pass').click()
    await expect(button(page, 'Continue')).toHaveCount(0)
    await button(page, 'Turn Results').click()
    await expect(page.getByRole('dialog')).toContainText('Rowan defeated')
    await button(page, 'Close').click()
    await expect(button(page, 'Accept Flaw')).toBeVisible()
  })
})

test('Review 26 · preview and confirm a Fusion with a mandatory Damage Tag', async ({ page }) => {
  const j = advance(journey(59, 2), {
    type: 'fuse',
    primary: { name: 'Steal Luck' },
    secondary: { name: 'False Shrine' },
  })
  await loadJourney(page, j)
  const desk = page.locator('.desk')
  const row = desk.locator('.growth-list').getByRole('button', { name: /Attack.*Fire/ })
  await expect(row).toContainText('Total 90')
  await row.tap()
  await expect(row).toHaveAttribute('aria-pressed', 'true')
  if (process.env.CAPTURES) await page.screenshot({ path: process.env.CAPTURES + '/fusion.png' })
  await button(page, 'Confirm +25 BP').tap()
  await expect(desk).toContainText('Gained [Attack] + [Fire]')
  await button(page, 'Keep Steal Luck').tap()
  await expect(row).toHaveCount(0)
})

test('Review 26 · show both losses before confirming an exchange', async ({ page }) => {
  const j = advance(journey(0, 0), {
    type: 'fuse',
    primary: { name: 'Shard Knife' },
    secondary: { name: 'Slip the Surface' },
  })
  await loadJourney(page, j)
  const desk = page.locator('.desk')
  await desk.getByRole('combobox').selectOption({ label: '[Attack] + [Slashing]' })
  await expect(desk).toContainText('Lose [Attack] + [Slashing]')
  await desk.getByText('Lose [Attack] + [Slashing]').scrollIntoViewIfNeeded()
  expect(await desk.locator('.scroll').evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
  if (process.env.CAPTURES) await page.screenshot({ path: process.env.CAPTURES + '/removal.png' })
  await button(page, 'Confirm Exchange').tap()
  await expect(desk.getByRole('combobox')).toHaveCount(0)
})

test.describe('Review 26 · phone', () => {
  test.use({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true })
  test('both Tags and full funding appear on the victory screen', async ({ page }) => {
    await loadJourney(page, afterVictory(117, 2, true))
    const desk = page.locator('.desk')
    await expect(desk).toContainText('Add [Bolster] + [Amplify Remove Bane]')
    await expect(desk).toContainText('+15 BP included')
    const options = desk.getByRole('group', { name: 'Choose one Reward' }).getByRole('button')
    await options.last().tap()
    await options.first().tap()
    await expect(desk).toContainText('+15 BP included')
    expect(await desk.locator('.scroll').evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
    if (process.env.CAPTURES)
      await page.screenshot({ path: process.env.CAPTURES + '/reward.png', scale: 'css' })
    await button(page, 'Accept Reward').tap()
    await expect(desk).toContainText('Gained [Bolster] + [Amplify Remove Bane]')
  })
})

for (const [seed, choice, add, site] of [
  [17, 2, 0, 9],
  [26, 0, 1, 8],
] as const) {
  test(
    'Review 28 · ' +
      (seed === 17 ? 'Explosive' : 'Multitarget') +
      ' Remove stages the chosen recipient and replays the committed choice',
    async ({ page }) => {
      let j = advance(journey(seed, choice), {
        type: 'fuse',
        primary: { name: 'Pry Loose' },
        secondary: { name: 'Buy Time' },
      })
      j = advance(j, { type: 'upgrade', add })
      if (j.evolution) j = advance(j, { type: 'evolve', accept: false })
      j = advance(visit(j, site), { type: 'pick', index: 1 })
      await loadJourney(page, j)
      const useButton = page.locator('.gold.use')
      await expect(page.getByRole('button', { name: 'Action Skills' })).toContainText('Pry Loose')
      await useButton.tap()
      const modal = page.getByRole('dialog', { name: 'Remove Boon' })
      await expect(modal).toBeVisible()
      const rows = modal.locator('.removal-list button')
      await expect(rows).toHaveCount(4)
      await rows.first().tap()
      await rows.nth(1).tap()
      await expect(rows.first()).toHaveAttribute('aria-pressed', 'false')
      await expect(rows.nth(1)).toHaveAttribute('aria-pressed', 'true')
      await expect(modal.getByRole('button', { name: /Remove 1/ })).toBeVisible()
      expect(await modal.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0)
      if (process.env.CAPTURES)
        await page.screenshot({ path: process.env.CAPTURES + '/remove-' + seed + '.png' })
      await page.keyboard.press('Escape')
      await expect(modal).toHaveCount(0)
      await useButton.press('Enter')
      await expect(modal.getByRole('button', { name: /Skip Remove/ })).toBeVisible()
      if (seed === 17) await rows.nth(1).press('Enter')
      await modal.getByRole('button', { name: seed === 17 ? /Remove 1/ : /Skip Remove/ }).tap()
      await expect(modal).toHaveCount(0)
      const expected = advance(j, { type: 'pick', index: seed === 17 ? { index: 1, remove: [1] } : 1 })
      await expect
        .poll(async () => {
          const raw = await page.evaluate(async (prefix) => {
            const db = await new Promise<IDBDatabase>((resolve, reject) => {
              const req = indexedDB.open('mutts-crawl')
              req.onsuccess = () => resolve(req.result)
              req.onerror = () => reject(req.error)
            })
            try {
              return await new Promise<string>((resolve, reject) => {
                const store = db.transaction('runs').objectStore('runs')
                const req = store.getAllKeys()
                req.onsuccess = () => {
                  const key = req.result.find((k) => String(k).startsWith(prefix))!
                  const header = store.get(key)
                  header.onsuccess = () => {
                    const body = store.get('state/' + JSON.parse(header.result).index + '/' + key)
                    body.onsuccess = () => resolve(body.result)
                  }
                }
                req.onerror = () => reject(req.error)
              })
            } finally {
              db.close()
            }
          }, stateVersion + '/')
          return decodeState(raw).battle?.picks.at(-1)
        })
        .toEqual(expected.battle!.picks.at(-1))
      await page.reload()
      await button(page, 'Continue').click()
      await page.locator('.saves button').first().click()
      await expect(page.locator('.group-play')).toBeVisible()
      await expect(modal).toHaveCount(0)
    }
  )
}
