// node scripts/review47/report.mjs [capture directory] [output file]
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { unitPay, clearPay, combatPay, price } from '../../src/journey/economy.ts'
import { enemyPackages, budget } from '../../src/rules/creation.ts'
import { equipmentFusionFee } from '../../src/rules/progression.ts'
const root = process.argv[2] ?? '.artifacts/review47'
const out = process.argv[3] ?? join(root, 'MUTTS-Build-Review-47.html')
const data = readFileSync(join(root, 'economy.log'), 'utf8')
  .trim()
  .split('\n')
  .map((row) => JSON.parse(row))
  .filter((row) => row.bp)
if (data.length !== 9) throw Error('Expected nine BP bands')
for (const row of data) {
  const { bp } = row
  const tiers = enemyPackages.filter((t) => budget(t).limit === bp)
  Object.assign(row, {
    name: tiers.join(' / '),
    solo: unitPay(bp),
    second: combatPay(1, [tiers[0]]),
    third: combatPay(2, [tiers[0]]),
    objective: clearPay(bp),
  })
}
const fusions = []
for (let x = 50; x <= 300; x += 25)
  for (let y = 50; y <= 300; y += 25) {
    const z = Math.ceil((x + y) / 2) + 25
    if (z > x) fusions.push({ x, y, z, fee: equipmentFusionFee(x, y, z), sale: Math.ceil(price(z) / 4) })
  }
const template = readFileSync(new URL('./report.html', import.meta.url), 'utf8')
writeFileSync(
  out,
  template
    .replace(/\/\*records\*\/\s*\[\]/, JSON.stringify(data))
    .replace(/\/\*quotes\*\/\s*\[\]/, JSON.stringify(fusions))
    .replace(
      /@shot-(\w+)/g,
      (_, name) =>
        'data:image/png;base64,' +
        readFileSync(join(root, '47-desktop-' + name + '.png')).toString('base64')
    )
)
console.log(out)
