import { examples } from './scenes.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const dir = '.artifacts/31f/'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox'],
})
const issues = []
async function open(width = 1040, height = 800, dpr = 1) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: dpr,
    hasTouch: dpr > 1,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(4000)
  page.on('pageerror', (e) => {
    console.log(e.message.slice(0, 250))
    issues.push(String(e))
  })
  page.on('requestfailed', (r) => issues.push(r.url().slice(0, 70)))
  await page.route('http://localhost/review.html', (route) =>
    route.fulfill({ path: dir + 'review.html', contentType: 'text/html' })
  )
  await page.goto('http://localhost/review.html')
  await page.waitForSelector('.play')
  await page.evaluate(() => document.fonts.ready)
  return page
}
async function capture(page, name) {
  await page.mouse.move(0, 0)
  await page.waitForTimeout(110)
  await page.locator('.game-window').screenshot({ path: dir + name + '.png', animations: 'disabled' })
}
// Label draws a dark shadow one pixel down and right. Measure only the
// cream pixels against the frame, including actual device scale and placement.
async function checkCenter(screen, selector = '.source-mark') {
  const boxes = await screen.locator(selector).evaluateAll((elements) =>
    elements.map((element) => {
      const frame = element.getBoundingClientRect()
      const c = element.querySelector('canvas')
      const rect = c.getBoundingClientRect()
      const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
      let left = c.width,
        top = c.height,
        right = 0,
        bottom = 0
      for (let y = 0; y < c.height; y++)
        for (let x = 0; x < c.width; x++) {
          const offset = 4 * (y * c.width + x)
          if (!pixels[offset + 3] || pixels[offset] < 128) continue
          left = Math.min(left, x)
          top = Math.min(top, y)
          right = Math.max(right, x + 1)
          bottom = Math.max(bottom, y + 1)
        }
      const dx = rect.width / c.width,
        dy = rect.height / c.height
      const scale = devicePixelRatio
      return [
        rect.left + left * dx - frame.left,
        frame.right - rect.left - right * dx,
        rect.top + top * dy - frame.top,
        frame.bottom - rect.top - bottom * dy,
        (right - left) * dx,
        (bottom - top) * dy,
      ].map((n) => Math.round(n * scale))
    })
  )
  assert(boxes.length)
  for (const [left, right, top, bottom, width, height] of boxes) {
    assert(width > 0 && height > 0)
    assert.deepEqual([left, top], [right, bottom], 'Visible text padding must match across the frame')
  }
}
try {
  const page = await open()
  const btn = (name) => page.getByRole('button', { name, exact: true })
  const icon = page.locator('.source-mark').first()
  // Inspect either copy without declaring a use, including while paging.
  const field = () => page.locator('.game-window').innerText()
  const select = (label, value) => page.getByLabel(label, { exact: true }).selectOption(value)
  const marks = ['EZ', 'i', '?']
  const rows = []
  async function compare(screen, title, start, width, height) {
    const strips = []
    for (const name of marks) {
      await screen
        .getByRole('group', { name: 'Marker' })
        .getByRole('button', { name, exact: true })
        .click()
      await screen.evaluate(() => window.scrollTo(0, 0))
      await screen.mouse.move(0, 0)
      await screen.waitForTimeout(95)
      const labels = screen.locator('.source-mark .zone-letter')
      assert.equal(await labels.count(), 2)
      for (const label of await labels.all()) {
        assert.equal(await label.textContent(), name)
      }
      await checkCenter(screen)
      const box = await screen.locator('.game-window').boundingBox()
      const shot = await screen.screenshot({ clip: { x: box.x + start, y: box.y, width, height } })
      strips.push(shot.toString('base64'))
      const first = screen.locator('.source-mark').first()
      await first.focus()
      await screen.keyboard.press('Enter')
      await screen.getByRole('dialog').waitFor()
      await screen.keyboard.press('Escape')
      await screen.waitForSelector('dialog', { state: 'detached' })
    }
    rows.push({ title, strips })
    await screen.getByRole('button', { name: 'EZ', exact: true }).click()
    await screen.evaluate(() => window.scrollTo(0, 0))
  }
  const baseline = await field()
  await compare(page, 'Sunken Kiln', 136, 272, 124)
  await select('Source', 'seal')
  await select('Layout', '24')
  await compare(page, 'Flooded Belfry', 136, 272, 124)
  await select('Source', 'pennants')
  await select('Layout', '24')
  await compare(page, 'Windmill Hills', 136, 272, 124)
  await select('Source', 'signal')
  assert.equal(await field(), baseline)
  await capture(page, 'field')
  assert.equal(await page.locator('.source-mark').count(), 2)
  await icon.focus()
  await page.keyboard.press('Enter')
  await capture(page, 'inspect')
  await page.keyboard.press('Escape')
  await page.waitForSelector('dialog', { state: 'detached' })
  assert.equal(await field(), baseline)
  await btn('Choose Target').click()
  await capture(page, 'picker')
  await checkCenter(page, '.source-slot')
  assert.equal(await page.locator('.target-row').filter({ hasText: 'Signal Drum' }).count(), 1)
  const roster = await field()
  await page.locator('.source-mark').last().click()
  await btn('Close').click()
  assert.equal(await field(), roster)
  await btn('Back').click()
  await icon.click()
  await btn('Target Signal Drum').click()
  await capture(page, 'target')
  await checkCenter(page)
  for (const name of ['i', '?', 'EZ']) {
    await btn(name).click()
    assert.equal(await page.locator('.source-mark[data-targeted=true]').count(), 2)
  }
  await page.locator('.use').click()
  await capture(page, 'remove')
  await page.locator('.removal-list button').first().click()
  await btn('Close').click()
  assert.equal(await page.locator('.source-mark[data-targeted=true]').count(), 2)
  await page.locator('.use').click()
  await page.locator('.removal-list button').first().click()
  await page.locator('.removal-actions button').last().click()
  await capture(page, 'result')
  await btn('Continue').click()
  await page.locator('.source-mark').last().click()
  assert.doesNotMatch(await page.locator('dialog').innerText(), /Boost Attack/)
  await btn('Close').click()
  await btn('Battle Log').click()
  assert.match(await page.locator('dialog').innerText(), /Signal Drum/)
  await capture(page, 'log')
  await btn('Close').click()
  await select('Source', 'reply')
  await icon.click()
  await btn('Target Answering Bronze').click()
  await page.locator('.use').click()
  await page.locator('.removal-list button').first().click()
  await page.locator('.removal-actions button').last().click()
  await btn('Continue').click()
  assert.equal(await page.locator('.source-mark').count(), 0)
  await select('Source', 'clear')
  assert.equal(await page.locator('.source-mark').count(), 0)
  await select('Source', 'signal')
  await select('Timing', 'crowd')
  const pending = await field()
  await capture(page, 'crowd')
  await icon.click()
  assert.equal(await page.getByRole('button', { name: 'Target Signal Drum' }).count(), 0)
  await btn('Close').click()
  assert.equal(await field(), pending)
  await select('Timing', 'deploy')
  const placement = await field()
  await icon.click()
  await btn('Close').click()
  assert.equal(await field(), placement)
  await capture(page, 'deploy')
  await select('Timing', 'turn')
  await select('Source', 'gust')
  await icon.click()
  assert.equal(await page.getByText('[Interactable]', { exact: true }).count(), 0)
  await btn('Close').click()
  await capture(page, 'gust')
  console.log(
    'Inspection, targeting, shared weakening, exhaustion, targeting roster, Reaction, Deployment and Battle Log passed.'
  )
  await select('Source', 'signal')
  await select('Timing', 'delay')
  await page.locator('.use').click()
  await page.getByRole('button', { name: /Hold.*Choose Targets/ }).click()
  if (await btn('Continue').count()) await btn('Continue').click()
  await page.getByRole('button', { name: /^Move/ }).click()
  await page.getByRole('button', { name: /Release.*Signal Drum/ }).click()
  await page.locator('.removal-list button').last().click()
  await page.locator('.removal-actions button').last().click()
  if (await btn('Continue').count()) await btn('Continue').click()
  await icon.click()
  assert.doesNotMatch(await page.locator('dialog').innerText(), /Boost Defend/)
  await btn('Close').click()
  await select('Timing', 'enemy')
  await capture(page, 'enemy')
  await icon.click()
  assert.match(await page.locator('dialog').innerText(), /Hinder Defend. 9/)
  await btn('Close').click()
  await btn('Continue').click()
  await icon.click()
  assert.match(await page.locator('dialog').innerText(), /Hinder Defend. 3/)
  await btn('Close').click()
  await select('Timing', 'deploy')
  let cases = 0
  const backgrounds = new Set()
  for (const [id, s] of Object.entries(examples)) {
    if (id === 'clear') continue
    await select('Source', id)
    for (const pattern of s.layouts) {
      await select('Layout', pattern)
      const controls = page.locator('.source-mark')
      assert.equal(await controls.count(), pattern.length)
      await checkCenter(page)
      const boxes = await controls.evaluateAll((elements) =>
        elements.map((e) => {
          const rect = e.getBoundingClientRect()
          const x = rect.left + rect.width / 2,
            y = rect.top + rect.height / 2
          const frame = e.closest('main').getBoundingClientRect()
          return [
            x - frame.left,
            y - frame.top,
            rect.width,
            rect.height,
            e.contains(document.elementFromPoint(x, y)),
          ]
        })
      )
      for (let i = 0; i < pattern.length; i++)
        assert.deepEqual(boxes[i], [136 * (Number(pattern[i]) - 1) + 68, 72, 48, 48, true])
      await icon.click()
      const dialog = page.getByRole('dialog')
      assert.equal(await dialog.getAttribute('aria-label'), s.name)
      const content = await dialog.innerText()
      for (const e of s.effects)
        assert(content.includes('[' + e.label.replace('X', e.x) + '] ' + e.magnitude))
      assert.equal(content.includes('[Interactable]'), s.interactable)
      assert(
        await dialog.evaluate((d) => d.scrollWidth === d.clientWidth && d.scrollHeight <= d.clientHeight)
      )
      await btn('Close').click()
      cases++
      if (!backgrounds.has(s.place)) {
        backgrounds.add(s.place)
        await capture(page, 'deployment-' + id)
      }
    }
  }
  console.log('Checked', cases, 'source layouts on', backgrounds.size, 'fields.')
  assert.equal(cases, 91)
  assert.equal(backgrounds.size, 7)
  const large = await open(1920, 1080)
  await compare(large, 'Sunken Kiln   /   2×', 272, 272, 216)
  await large.screenshot({ path: dir + 'detail.png', clip: { x: 200, y: 0, width: 688, height: 236 } })
  await large.locator('.source-mark').last().click()
  assert.equal(
    await large
      .locator('.source-mark .zone-letter')
      .first()
      .evaluate((e) => e.getBoundingClientRect().width),
    64
  )
  await large.close()
  const phone = await open(844, 390, 3)
  await capture(phone, 'phone-field')
  await checkCenter(phone)
  await phone.locator('.source-mark').last().tap()
  await capture(phone, 'phone')
  assert(
    await phone.locator('dialog').evaluate((d) => {
      const box = d.getBoundingClientRect()
      return box.top >= 0 && box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight
    })
  )
  await phone.getByRole('button', { name: 'Target Signal Drum' }).tap()
  await phone.locator('.use').tap()
  await phone.locator('.removal-list button').last().tap()
  await phone.locator('.removal-actions button').last().tap()
  await phone.getByRole('button', { name: 'Continue' }).tap()
  assert.equal(await phone.locator('.source-mark').count(), 2)
  const box = await phone.locator('.game-window').boundingBox()
  assert.equal(Math.round(box.width * 3), 1920)
  assert.equal(Math.round(box.height * 3), 1080)
  await phone.close()
  console.log('Hold, release and touch at 2× native passed.')
  // Each crop comes directly from the running combat view at 1× or 2×.
  await page.evaluate((items) => {
    const sheet = document.createElement('div')
    sheet.id = 'sheet'
    sheet.innerHTML =
      '<header>Environmental Zones <small>BUILD REVIEW 31F</small></header>' +
      '<section><b>A · EZ</b><b>B · i</b><b>C · ?</b></section>' +
      items
        .map(
          ({ title, strips }) =>
            '<h2>' +
            title +
            '</h2><section>' +
            strips.map((strip) => '<img src="data:image/png;base64,' + strip + '">').join('') +
            '</section>'
        )
        .join('')
    const style = document.createElement('style')
    style.textContent = `
      #sheet{width:max-content;background:#191528;padding:22px 26px 26px;color:#fff1ce;font:30px var(--face)}
      #sheet header{font:42px/1 var(--face);color:#ffd58d;display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}
      #sheet small{color:#8be0d2;font-size:21px;letter-spacing:1px}
      #sheet section{display:grid;grid-template-columns:repeat(3,272px);gap:12px}
      #sheet b{font:29px/36px var(--face);text-align:center;background:#3b2a49;border-bottom:2px solid #966879}
      #sheet h2{margin:13px 0 6px;font:23px/1 var(--face);color:#e4c5b3}
      #sheet img{display:block}
    `
    document.head.append(style)
    document.body.replaceChildren(sheet)
    return Promise.all([...sheet.querySelectorAll('img')].map((img) => img.decode()))
  }, rows)
  await page.locator('#sheet').screenshot({ path: dir + 'comparison.png' })
  console.log(issues.slice(0, 5))
  assert.equal(issues.length, 0)
} finally {
  await browser.close()
}
