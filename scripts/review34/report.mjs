// A review document only. All captures come from the packaged playtest
// or the isolated study, never from a retired asset directory.
import { readFileSync, writeFileSync } from 'node:fs'
const folder = '.artifacts/review34/'
const files = (k) => readFileSync(folder + k)
const json = (k) => JSON.parse(files(k + '.json'))
const all = json('maps')
const maps = [
  [
    32,
    16,
    'Bell · Long detour',
    'A distant key sends the player back through three rooms. In the study, the Sluice Wheel and guardian are enough to ring the Bell. The optional vault is still off the main route.',
  ],
  [
    6,
    17,
    'Kiln · A second path',
    'This floor still requires the key for the stairs. One dry corridor east of the key room means the player can keep going instead of returning to the entrance. It never reaches the vault.',
  ],
  [
    8,
    16,
    'Seal · Two ways around',
    'The study leaves the guardian as the only requirement for the Seal. In the current layout a longer walk can avoid repeating rooms, even though one shortest route doubles back.',
  ],
  [
    7,
    17,
    'Seal · Short floor',
    'A tradeoff. A player who knows the map can reach this Seal in just two crossings. The guardian remains mandatory. The wheel and treasure are still available.',
  ],
  [
    27,
    16,
    'Relic · No change',
    'A Relic still needs a key and a guardian victory. This long branch survives both proposals. This example shows where the study leaves substantial backtracking.',
  ],
].map(([world, entrance, title, desc]) => ({
  ...all.find((r) => !r.cycle && !r.level && r.world === world && r.entrance === entrance),
  title,
  desc,
}))
const shot = (label, file, info) => [
  label,
  'data:image/png;base64,' + files(file + '.png').toString('base64'),
  info,
]
const frames = [
  [
    'Chest targeting',
    'Seed 6 · Sunken Kiln. The player stands still throughout the comparison.',
    shot('Arrival', 'Kiln-vault-field', 'The action panel initially offers Treasure Chest.'),
    shot(
      'One tick later',
      'Kiln-vault-enemy',
      'Current game. A roaming Enemy has become the nearest target. Space now inspects it. The chest can still be tapped.'
    ),
    shot(
      'Study',
      'Kiln-vault-stable',
      'The study keeps Treasure Chest selected until the player moves or uses the object. The Enemy is still a valid direct target.'
    ),
    shot(
      'After opening',
      'Kiln-vault-opened',
      'Current game after tapping the chest directly. Looting does not require a fight.'
    ),
  ],
  [
    'Ferry Trader',
    'Seed 0 · Sunken Kiln. Rowan found a Rainfall Tonic before returning to the trader.',
    shot(
      'Current',
      'duplicate-shelf',
      'The 100 Wealth Buy button is enabled for an item already in the party.'
    ),
    shot(
      'After Buy',
      'duplicate-result',
      'The game rejects the duplicate, closes the shop and keeps the money.'
    ),
    shot(
      'Study',
      'duplicate-owned',
      'The study follows the town Market. Owned replaces the unusable purchase.'
    ),
    shot(
      'Study on phone',
      'duplicate-phone-owned',
      'The same correction in an emulated landscape phone browser.'
    ),
  ],
  [
    'Belfry and Kiln',
    'Both locations use the same room and objective rules. The approved art and Environmental Zone pools are different.',
    shot(
      'Belfry',
      'Belfry-water-field',
      'The Flooded Belfry, seed 32. The flooded passage leads only to the treasure room.'
    ),
    shot(
      'Kiln',
      'Kiln-water-field',
      'The Sunken Kiln, seed 6. The Sluice Wheel opens the treasure passage.'
    ),
    shot('Wheel', 'Kiln-wheel-phone-field', 'The Kiln wheel on the emulated phone.'),
    shot(
      'Journal',
      'Kiln-wheel-phone-journal',
      'Current Journal after drainage and a reload. The wheel is optional here.'
    ),
    shot(
      'Guardian',
      'Belfry-guard-notice',
      'Current Bell objective after collecting the key and draining the floor. The guardian still blocks completion.'
    ),
  ],
]
const saves = Object.fromEntries(
  Object.entries({
    'Belfry 32': 'Belfry',
    'Kiln 6': 'Kiln',
    'Chest target': 'Kiln-vault',
    'Ferry Trader': 'duplicate',
  }).map(([key, name]) => [key, files(name + '.json').toString('base64')])
)
const credits = [
  readFileSync('SOURCES.md', 'utf8'),
  readFileSync('node_modules/@fontsource/jersey-10/LICENSE', 'utf8'),
]
  .join('\n')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
const body = readFileSync('scripts/review34/review.html', 'utf8')
  .replace('__CREDITS__', () => credits)
  .replace(
    '__FONT__',
    readFileSync('node_modules/@fontsource/jersey-10/files/jersey-10-latin-400-normal.woff2', 'base64')
  )
  .replace('__DATA__', () => JSON.stringify({ maps, results: json('results'), frames, saves }))
writeFileSync(process.argv[2] || folder + 'review.html', body)
console.log('Saved', body.length, 'bytes')
