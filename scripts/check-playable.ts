import { clearGuard } from './belfry.ts'
// Sample real decisions through validated replay. No fixture routes exist in the game.
import { preview } from 'vite'
import { chromium } from '@playwright/test'
import { strict as assert } from 'node:assert'
import { pick } from './policy.ts'
import { advance, encode, slot, type Journey } from '../src/journey/journey.ts'
import { valleyJourney as journey } from './valley-fixture.ts'
import { visit, approach } from './play-route.ts'
import { area } from '../src/world/travel.ts'
import { use } from './play-route.ts'

const cases = new Map<string, Journey>()
function keep(name: string, j: Journey) {
  if (!cases.has(name)) cases.set(name, j)
}
for (let seed = 0; seed < 28; seed++) {
  const start = journey(seed, (seed % 3) as 0 | 1 | 2)
  const i = area(start).sites.findIndex((s) => s.type === 'enemy')
  let j = visit(start, i)
  for (let n = 0; j.battle && n < 130; n++) {
    const b = j.battle
    keep(b.next.options.length ? b.next.title : b.combat.stage, j)
    if (b.combat.stage === 'defeat')
      keep(
        'confirm',
        advance(j, { type: 'pick', index: b.next.options.findIndex((o) => o.cmd.type === 'death') })
      )
    if (!b.next.options.length) {
      const next = advance(j, { type: 'finish' })
      if (next.offer) {
        keep('Rewards', next)
        const accepted = advance(next, { type: 'reward', accept: true })
        if (accepted.evolution) keep('Evolution', accepted)
      }
      break
    }
    j = advance(j, { type: 'pick', index: b.next.options.indexOf(pick(b)) })
  }
  if (cases.has('survived') && cases.has('Critical Success') && cases.has('Rewards')) break
}
// In the Review 22 draw the third Build clears this seeded Kiln route.
const cleared = use(clearGuard(use(use(use(visit(journey(0, 2), 3), 3), 4), 2)), 1)
if (cleared.dungeon?.complete) keep('Training', use(cleared, 1))
console.log([...cases.keys()])
const server = await preview({ preview: { host: '127.0.0.1', port: 4213, strictPort: true } })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--no-sandbox'],
})
try {
  const context = await browser.newContext({
    viewport: { width: 960, height: 540 },
    reducedMotion: 'reduce',
  })
  await context.addInitScript(() => {
    type Sound = { loop: boolean; duration: number; time: number }
    const test = window as typeof window & { sounds: Sound[] }
    test.sounds = []
    const old = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args: Parameters<typeof old>) {
      if (this.buffer)
        test.sounds.push({ loop: this.loop, duration: this.buffer.duration, time: args[0] ?? 0 })
      return old.apply(this, args)
    }
  })
  const page = await context.newPage()
  page.setDefaultTimeout(6000)
  const errors: string[] = []
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text())
  })
  const url = server.resolvedUrls!.local[0]
  await page.goto(url)
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  const snap = async (name: string) => {
    await page.mouse.move(2, 535)
    await page.waitForTimeout(110)
    if (process.env.CAPTURES)
      await page.screenshot({ path: process.env.CAPTURES + '/' + name.replaceAll(' ', '-') + '.png' })
  }
  await btn('New Journey').click()
  await btn('Rolled Builds').click()
  await snap('builds')
  await btn('Choose Build').nth(2).click()
  await btn('Begin Journey').click()
  await btn('Leave Town').waitFor()
  await snap('town')
  await btn('Party').click()
  await snap('Party')
  await btn('Back').click()
  await btn('Menu').click()
  await snap('Menu')
  await btn('Bestiary').click()
  await snap('Empty')
  await btn('Back').click()
  await btn('Return to Title').click()
  {
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    await context.setOffline(true)
    await page.reload()
    await btn('Continue').waitFor()
    console.log('Offline start passed')
  }
  async function open(j: Journey) {
    await page.evaluate(
      async ([key, data]) => {
        const db = await new Promise<IDBDatabase>((resolve) => {
          const r = indexedDB.open('mutts-crawl', 1)
          r.onsuccess = () => resolve(r.result)
        })
        await new Promise<void>((resolve) => {
          const tx = db.transaction('runs', 'readwrite')
          tx.objectStore('runs').put(data, key)
          tx.oncomplete = () => resolve()
        })
        db.close()
      },
      [slot + '/qa', JSON.stringify({ time: Date.now() + 500000, place: 'QA', raw: encode(j) })]
    )
    await page.reload()
    await btn('Continue').click()
    await page.locator('.saves button').first().click()
  }
  // Play through a real encounter without injecting decisions or editing combat state.
  // Town Crier meets the Scarab. Save during its first Turnpike Reaction.
  const field = advance(journey(53, 0, undefined, true), { type: 'explore', native: true })
  const first = area(field).sites.findIndex((s) => s.type === 'enemy')
  await open(approach(field, first))
  await page.locator('.explore-field canvas').waitFor()
  await page.locator('.explore-field [role=status]').waitFor({ state: 'hidden' })
  await page.keyboard.press('Space')
  await btn('Fight').click()
  await btn('Deploy').waitFor()
  const cues = () =>
    page.evaluate(
      () =>
        (window as typeof window & { sounds: { time: number; loop: boolean; duration: number }[] })
          .sounds
    )
  await page.waitForFunction(
    () =>
      (window as typeof window & { sounds: { loop: boolean }[] }).sounds.filter((x) => x.loop).length >=
      2
  )
  const recorded = await cues()
  const march = recorded.find((x) => Math.abs(x.duration - 1.45) < 0.01)
  assert.ok(march)
  assert.ok(recorded.some((x) => x.loop && Math.abs(x.time - march.time - 1.125) < 0.001))
  async function acknowledge() {
    while (await btn('Continue').isVisible()) await btn('Continue').click()
  }
  await btn('Deploy').click()
  await acknowledge()
  const attack = page.locator('.turn-page button.use')
  for (let n = 0; n < 5; n++) {
    await attack.click()
    await acknowledge()
  }
  await btn('End Turn').click()
  await acknowledge()
  await btn('Pass').waitFor()
  await btn('Menu').click()
  await btn('Return to Title').click()
  await btn('Continue').click()
  await page.locator('.saves button').filter({ hasText: 'Combat' }).first().click()
  // With SRD 42 the Scarab survives Round 1. Verify the pending decision
  // survived too, then play the same strategy until victory or a test failure.
  await btn('Pass').click()
  await acknowledge()
  for (let n = 0; n < 24 && !(await btn('Collect Rewards').isVisible()); n++) {
    if (await btn('Pass').isVisible()) await btn('Pass').click()
    else if ((await attack.isVisible()) && (await attack.isEnabled())) await attack.click()
    else await btn('End Turn').click()
    await acknowledge()
  }
  await btn('Collect Rewards').waitFor()
  await page.waitForFunction(() =>
    (window as typeof window & { sounds: { duration: number }[] }).sounds.some(
      (x) => Math.abs(x.duration - 3.72) < 0.02
    )
  )
  await btn('Collect Rewards').click()
  await page.locator('.explore-field canvas').waitFor()
  assert.equal((await cues()).filter((x) => Math.abs(x.duration - 1.45) < 0.01).length, 1)
  console.log('Field interaction, To Arms, mid-battle save, Victory and return passed')
  for (const [name, j] of cases) {
    await open(j)
    if (j.battle) await page.locator('.group-play').waitFor()
    await snap(name)
    if (name === 'Your Turn')
      assert.deepEqual(
        await page
          .locator('.turn-page,.turn-page>*')
          .evaluateAll((els) =>
            els
              .filter((e) => e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight)
              .map((e) => e.className)
          ),
        []
      )
    if (name === 'Your Turn') {
      await btn('Battle Log').click()
      await snap('Log')
      await btn('Close').click()
      await btn('Action Skills').click()
      await snap('Action')
      await btn('Close').click()
      await btn('Menu').click()
      await snap('CombatMenu')
      await btn('Bestiary').click()
      await snap('Bestiary')
    }
    if (name === 'won' || name === 'survived') {
      await btn(name === 'won' ? 'Collect Rewards' : 'Return to Town').click()
      await page.locator('.group-play').waitFor({ state: 'hidden' })
    }
    if (name === 'Rewards') {
      await btn('Accept Reward').click()
      await page.locator('.commands .gold').click()
      await page.locator('.explore-field canvas').waitFor()
    }
    if (name === 'Training') {
      await page.locator('.service > button:enabled').first().click()
      await page.locator('.commands .gold').click()
      await page.locator('.desk .scroll>button').first().click()
      if (await page.locator('.commands .gold').count()) await page.locator('.commands .gold').click()
    }
    if (name === 'confirm') {
      await btn('Confirm Death').click()
      await btn('End Journey').click()
      await snap('ended')
    }
  }
  for (let seed = 1; seed <= 12; seed++) {
    const fresh = journey(seed, 0)
    const enemy = area(fresh).sites.findIndex((s) => s.type === 'enemy')
    await open(visit(fresh, enemy))
    await btn('Deploy').waitFor()
    await page.waitForTimeout(60)
  }
  await btn('Menu').click()
  await btn('Bestiary').click()
  const rows = page.locator('.species')
  assert.equal(await rows.count(), 4)
  assert.equal(await rows.locator('button').count(), 0)
  assert.equal(await rows.locator('canvas[width="72"][height="72"]').count(), await rows.count())
  await snap('Bestiary-Headshots')
  await btn('Next Page').click()
  assert.ok((await rows.count()) > 0)
  await snap('Bestiary-More')
  assert.deepEqual(errors, [])
  console.log('Decisions, menus and save replay passed')
} finally {
  await browser.close()
  await server.close()
}
