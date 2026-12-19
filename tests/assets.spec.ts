import { globSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { build } from 'vite'
import {
  detailBacking,
  panelJewels,
  panelPalette,
  portraitColors,
  sourceGridOrigins,
  type PortraitTheme,
} from '../scripts/sprites/portrait.ts'
import { models } from '../src/journey/characters.ts'

test('Portrait accents and backings follow the active panel and require a known theme', () => {
  expect(portraitColors('Windmill-Hills')).toEqual(['#70ad55', '#192829', '#33483a'])
  expect(detailBacking('Windmill-Hills')).toBe('#33483a')
  expect(detailBacking('Riverside-Plaza')).toBe('#294356')
  expect(portraitColors('Flooded-Belfry')).toEqual(['#539de3', '#1c1b39', '#40386a'])
  expect(portraitColors('Sunken-Kiln')).toEqual(['#f78333', '#301823', '#5e3035'])
  expect(portraitColors('Ember-Foundry')).toEqual(['#f39085', '#281d29', '#563940'])
  const fields = JSON.parse(readFileSync('docs/visual/approved/fields-06c-v5/colors.json', 'utf8'))
  for (const key of ['Ferry-Crossing', 'Autumn-Weir'] as const) {
    const leather = fields[key].leather.split(' ')
    for (const slot of ['primary', 'secondary', 'edge'] as const) {
      expect(panelPalette(key)[slot]).toEqual(
        fields[key][slot].split(' ').map((hex: string) => parseInt(hex, 16))
      )
    }
    expect(portraitColors(key).slice(1)).toEqual([leather[13], leather[15]].map((hex) => '#' + hex))
  }
  expect(panelJewels('Ember-Foundry')).toEqual(['#f39085', '#ffe3ce'])
  expect(panelJewels('Autumn-Weir')).toEqual(['#a4be66', '#eff793'])
  const luminance = (color: number) =>
    [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
      const v = ((color >> (16 - 8 * i)) & 255) / 255
      return sum + weight * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    }, 0)
  const contrast = (light: number, dark: number) => (luminance(light) + 0.05) / (luminance(dark) + 0.05)
  for (const key of [
    'Riverside-Plaza',
    'Windmill-Hills',
    'Flooded-Belfry',
    'Sunken-Kiln',
    'Ferry-Crossing',
    'Ember-Foundry',
    'Autumn-Weir',
  ] as const) {
    const {
      backing,
      primary,
      jewels: [trim, highlight],
    } = panelPalette(key)
    for (const color of [...backing, parseInt(detailBacking(key).slice(1), 16)])
      expect(contrast(trim, color), key).toBeGreaterThanOrEqual(3)
    expect(contrast(highlight, primary[2]), key).toBeGreaterThanOrEqual(4.5)
    expect(contrast(highlight, trim), key).toBeGreaterThanOrEqual(1.7)
    expect(portraitColors(key)[0]).toBe(panelJewels(key)[0])
    expect(portraitColors(key, true)).toEqual(['#c85647', '#482439', '#5d2d3c'])
  }
  expect(() => portraitColors('unknown' as PortraitTheme)).toThrow(/Missing portrait theme/)
})

test('Compact portraits preserve crops and switch backing when the panel changes', async ({ page }) => {
  expect(Object.keys(sourceGridOrigins)).toEqual(models.slice(0, 8))
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      lib: { entry: 'scripts/sprites/portrait.ts', name: 'portraits', formats: ['iife'] },
    },
  })
  const bundle = Array.isArray(result) ? result[0] : result
  if (!('output' in bundle)) throw Error('Expected one review bundle')
  await page.addScriptTag({ content: bundle.output[0].code })
  const image = (path: string) =>
    'data:image/png;base64,' + readFileSync('docs/visual/' + path, 'base64')
  const mismatches = await page.evaluate(
    async (inputs) => {
      const api = (window as unknown as { portraits: typeof import('../scripts/sprites/portrait.ts') })
        .portraits
      const load = async (src: string) => {
        const img = new Image()
        img.src = src
        await img.decode()
        return img
      }
      const canvas = document.createElement('canvas')
      canvas.width = 960
      canvas.height = 540
      const c = canvas.getContext('2d')!
      const header = document.createElement('canvas')
      header.width = 960
      const service = header.getContext('2d')!
      const failures: string[] = []
      const roster = new Map<
        string,
        { stance: HTMLImageElement; portraitOrigin: readonly [number, number] }
      >()
      for (const [id, source, scene, theme, y, origin] of inputs) {
        c.drawImage(await load(scene), 0, 0)
        const [sx, sy] = origin
        const pixels = () => c.getImageData(698, y, 72, 72).data
        const expected = pixels()
        // The approved Mill Party geometry predates the brighter leaf-green trim.
        if (id === 'Party') {
          for (let i = 0; i < expected.length; i += 4) {
            const x = (i / 4) % 72,
              y = Math.floor(i / (4 * 72))
            if (x >= 4 && x < 68 && y >= 4 && y < 68) continue
            if (expected[i] === 0x61 && expected[i + 1] === 0x98 && expected[i + 2] === 0x4d)
              expected.set([0x70, 0xad, 0x55], i)
          }
        }
        // Leave only the four cut corners over the underlying panel.
        c.clearRect(700, y, 68, 72)
        c.clearRect(698, y + 2, 72, 68)
        const stance = await load(source)
        const enemy = id === 'Lantern Frog'
        api.drawCompactPortrait(c, stance, y, theme, { sx, sy, mirror: enemy, enemy })
        if (pixels().some((v, i) => v !== expected[i])) failures.push(id)
        if (!enemy) {
          const model = id === 'P03' ? 'design-03' : 'Rowan'
          roster.set(model, { stance, portraitOrigin: origin })
          api.drawServicePortrait(service, { model }, roster, theme)
          const actual = service.getImageData(702, 67, 64, 64).data
          const reference = c.getImageData(702, y + 4, 64, 64).data
          if (actual.some((value, i) => value !== reference[i])) failures.push(id + ' service')
        }
        if (id === 'P03') {
          // The very same actor moves from a title menu to the Windmill Hills panel.
          // Check all three material colors without changing a single stance pixel.
          api.drawCompactPortrait(c, stance, y, 'Windmill-Hills', { sx, sy })
          const actual = pixels()
          const replace = new Map([
            [0x439f96, 0x70ad55],
            [0x193340, 0x192829],
            [0x1e4350, 0x33483a],
          ])
          const rgb = (d: Uint8ClampedArray, i: number) => (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]
          const used = new Set<number>()
          for (let i = 0; i < actual.length; i += 4) {
            const old = rgb(expected, i)
            if (replace.has(old)) used.add(old)
            if (rgb(actual, i) !== (replace.get(old) ?? old)) failures.push('Windmill Hills')
          }
          if (used.size !== 3) failures.push('Incomplete frame color coverage')
        }
      }
      return failures
    },
    [
      [
        'Party',
        image('source-grid-128/frames/01.png'),
        image('approved/daylight-08g-v1/frames/Mill-Party.png'),
        'Windmill-Hills',
        54,
        sourceGridOrigins.Rowan,
      ],
      [
        'Rowan',
        image('source-grid-128/frames/01.png'),
        image('approved/interface-04b-v3/10-Combat-1x.png'),
        'Riverside-Plaza',
        54,
        sourceGridOrigins.Rowan,
      ],
      [
        'Lantern Frog',
        image('approved/enemy-study-01/roster/frames/02-lantern-frog.png'),
        image('approved/interface-04b-v3/10-Combat-1x.png'),
        'Riverside-Plaza',
        158,
        [45, 38],
      ],
      [
        'P03',
        image('source-grid-128/frames/03.png'),
        image('approved/interface-04f-v4/28-Goldfield.png'),
        'Riverside-Plaza',
        54,
        sourceGridOrigins['design-03'],
      ],
    ] as const
  )
  expect(mismatches).toEqual([])
})

test('the release includes the reviewed launcher, audio and offline shell', () => {
  const html = readFileSync('dist/index.html', 'utf8')
  expect(html).toMatch(/\/MUTTS-Crawl\/assets\/index-[\w-]+\.js/)
  expect(html).toMatch(/\/MUTTS-Crawl\/assets\/index-[\w-]+\.css/)
  for (const file of readdirSync('public')) expect(digest('dist/' + file)).toBe(digest('public/' + file))
  const audio = globSync('dist/assets/*.wav')
  expect(audio).toHaveLength(15)
  const masters = globSync([
    'docs/visual/approved/music-10{a,b,c}-v1/Music/*.wav',
    'docs/visual/approved/pulse-10a-v2/Effects/B/*.wav',
  ])
  expect(audio.map(digest).sort()).toEqual(masters.map(digest).sort())
  const worker = readFileSync('dist/sw.js', 'utf8')
  for (const file of globSync('dist/**/*').filter((f) => statSync(f).isFile() && f !== 'dist/sw.js'))
    expect(worker).toContain(JSON.stringify(file.slice(5)))
  expect(globSync('src/**/*.{png,webp,avif,jpg,jpeg,gif,svg,ico,bmp,mp3,wav,ogg,woff,woff2}')).toEqual(
    []
  )
  expect(readdirSync('public').sort()).toEqual([
    'favicon.png',
    'icon-192.png',
    'icon-512.png',
    'manifest.webmanifest',
  ])
})

const archive = 'docs/visual/retired-do-not-use'
const digest = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex')

test('the official sprites, Full Title launcher and Golden M favicon match their references', () => {
  verifyApprovedFiles('launcher-01', 'e0270c9f02ab41e38b496049cc2d189bd523614411e410ebba9a0a7779cd2235')
  verifyApprovedFiles('favicon-01', '2f698441ce35c7e1707b1deeea36e83fceeb0ccf08b4d247a70b35d98d682b08')
  expect(digest('docs/visual/source-grid-128/characters.png')).toBe(
    'fe3e1a3d28217a85a7c194dbc0eee826b7466a0b29fda292828d033b4707da66'
  )
  expect(
    ['favicon.png', 'icon-192.png', 'icon-512.png'].map((file) => digest('public/' + file))
  ).toEqual([
    digest('docs/visual/approved/favicon-01/01-Golden-M.png'),
    '1a2828981f8761b3b28ff0cc67af132a2f052f128bddbcb714fa166878605216',
    '84e44aba30b2530b9ab276210e919f35e57fec05c45f12f82de517f3cc15ed2f',
  ])
})

function verifyApprovedFiles(set: string, expected: string) {
  const folder = 'docs/visual/approved/' + set
  const manifest = folder + '/SHA256SUMS'
  expect(digest(manifest)).toBe(expected)
  for (const entry of readFileSync(manifest, 'utf8').trim().split('\n')) {
    const [hash, file] = entry.split('  ')
    expect(digest(folder + '/' + file), file).toBe(hash)
  }
}

test('07b v5 preserves the eight approved locations and four waterway studies', () => {
  const set = 'locations-07b-v5'
  verifyApprovedFiles(set, '031b026b4c37f30f9e3eb22ed0bbfbb97cf0c1a4e8d40f423d401c1246f01d05')
  const root = 'docs/visual/approved/' + set
  const places = JSON.parse(readFileSync(root + '/places.json', 'utf8')) as { id: string }[]
  expect(places).toHaveLength(8)
  expect(readdirSync(root + '/sprites').sort()).toEqual(places.map(({ id }) => id + '.png').sort())
  expect(readdirSync(root + '/water').sort()).toEqual([
    'Bellwater-River.png',
    'Flooded-Belfry-River.png',
    'Lantern-Weir-River.png',
    'Mill-Town-River.png',
  ])
})

test('07c v2 preserves the approved travel views without the retired manual visit', () => {
  const set = 'travel-07c-v2'
  verifyApprovedFiles(set, '3b54ff595c593d5fd68a7298f87929fb979090e140f7a00bee310a47e71f2dcd')
  const frames = readdirSync('docs/visual/approved/' + set + '/frames')
  expect(frames).toContain('14-08-found.png')
  expect(frames).not.toContain('14-07-visit.png')
})

test('07c v4 keeps only the approved four-way overworld view', () => {
  const set = 'travel-07c-v4'
  verifyApprovedFiles(set, '1ee7faadd2c2ca1bd5f58172f8f79ab8795d943af555e43f40e2e34496fb75fa')
  const folder = 'docs/visual/approved/' + set
  expect(readdirSync(folder).sort()).toEqual(['01-Four-Way.png', 'SHA256SUMS'])
  const reviewed = readFileSync('docs/visual/batch-07c-v4.sha256', 'utf8').split('\n')
  expect(reviewed).toContain(digest(folder + '/01-Four-Way.png') + '  ./frames/01-Four-Way.png')
})

test('the four environmental references preserve the reviewed native fields', () => {
  verifyApprovedFiles('environments', 'b9f0e3975fb260a6c44c1b92295e449bbc59d825ec3fba6db6c7c5d338949055')
})

test('08f preserves both herbalists and 19 personal Flaw views per town without the old room art', () => {
  const set = 'flaws-08f-v1'
  verifyApprovedFiles(set, 'd60f62fce373c74ff4695bb6a04c99f28b2932ce5ee9897f3fc86f6cf7edc4fb')
  const root = 'docs/visual/approved/' + set
  const reviewed = new Set(readFileSync('docs/visual/batch-08f-v1.sha256', 'utf8').split('\n'))
  const files = readFileSync(root + '/SHA256SUMS', 'utf8')
    .trim()
    .split('\n')
  expect(files).toHaveLength(43)
  for (const line of files) expect(reviewed.has(line), line).toBe(true)
  expect(readdirSync(root + '/source/art').sort()).toEqual([
    'Bellwater-Herbalist.png',
    'Bellwater-Portrait.png',
    'Mill-Herbalist.png',
    'Mill-Portrait.png',
  ])
  const frames = readdirSync(root + '/frames')
  for (const town of ['Bellwater', 'Mill']) {
    expect(frames.filter((name) => name.includes('-' + town + '-'))).toHaveLength(19)
  }
})

test('08g keeps each town entrance and all eight reviewed daylight interiors together', () => {
  const set = 'daylight-08g-v1'
  verifyApprovedFiles(set, '97eaa211c57cfb8fcc8f18f2f3c0495f4ee5e41af52b5ebfd0bfde596f944585')
  const root = 'docs/visual/approved/'
  const reviewed = new Set(readFileSync('docs/visual/batch-08g-v1.sha256', 'utf8').split('\n'))
  const entrances = {
    Bellwater: 'bellwater-08a-v3/Bell-Steps.png',
    Mill: 'mill-town-08b-v3/Mill-Yard.png',
  }
  const backgrounds: string[] = []
  for (const [town, entrance] of Object.entries(entrances)) {
    expect(reviewed).toContain(digest(root + entrance) + '  ./source/original/' + town + '-Town.png')
    for (const room of ['Rest', 'Market', 'Fusion', 'Flaws']) {
      backgrounds.push(town + '-' + room + '.png')
    }
  }
  expect(readdirSync(root + set + '/art').sort()).toEqual(backgrounds.sort())
  for (const line of readFileSync(root + set + '/SHA256SUMS', 'utf8')
    .trim()
    .split('\n')) {
    expect(reviewed.has(line), line).toBe(true)
  }
})

test('06c v3 preserves the approved Ember Foundry field alone', () => {
  const set = 'fields-06c-v3'
  verifyApprovedFiles(set, 'a8e2ec22100966b2714c9eee2982276a87d41dd89b06f356502f84c9d965237b')
  expect(readdirSync('docs/visual/approved/' + set).sort()).toEqual([
    'SHA256SUMS',
    'ember-foundry-E7.png',
  ])
})

test('06c v5 preserves only the two approved fields and their adaptable UI', () => {
  const set = 'fields-06c-v5'
  verifyApprovedFiles(set, 'e90d2786dc4f85763e6440eef7ada5dc4115e5a073f5b67a3d621d8020bb4dbe')
  const folder = 'docs/visual/approved/' + set
  const reviewed = new Set(readFileSync('docs/visual/batch-06c-v5.sha256', 'utf8').split('\n'))
  const paths = [
    'source/inputs/bellwater-causeway-W17.png',
    'source/inputs/bellwater-causeway-W18.png',
    'source/inputs/Ferry-Crossing-leather.png',
    'source/inputs/Autumn-Weir-leather.png',
    'source/colors.json',
    'Panels.png',
  ]
  const files = paths.map((path) => path.split('/').at(-1)!)
  expect(readdirSync(folder).sort()).toEqual([...files, 'SHA256SUMS'].sort())
  for (const [index, path] of paths.entries()) {
    expect(reviewed.has(digest(folder + '/' + files[index]) + '  ./' + path), path).toBe(true)
  }
})

test('04a v11 preserves the Fine Brass corners and four approved combat views', () => {
  verifyApprovedFiles(
    'interface-04a-v11',
    'b94372fd9dc354d01042f54a8bd4d1fd967c74cc936489c9246ae7c284aa4201'
  )
})

test('04b v1 preserves the approved targeting and Reaction views', () => {
  verifyApprovedFiles(
    'interface-04b-v1',
    '76dbafc2f06ab8b741357d4d87e2448e96e0695a22960b2b4065ecfb009af0d2'
  )
})

test('04b v3 preserves the approved turn controls, Battle Log and details', () => {
  verifyApprovedFiles(
    'interface-04b-v3',
    'b14565abfe3797d8ae9896ba377933f8fa9282abca1a3d2d385878fd05f5498c'
  )
})

test('04c v5 preserves The Crossing, the full title and all four main menu selections', () => {
  verifyApprovedFiles(
    'interface-04c-v5',
    '2d5298b5ef96c3775a5402278a44b234b691d26c796fa796b6c7c4e063c16ddf'
  )
})

test('Sheet D preserves all eight approved characters including the three revised mouths', () => {
  verifyApprovedFiles('sheet-d', '052344ca5b7e6a4a0d7233ff4f7d36e1882d0083e70cb275386b23513b9ba68b')
})

test('04d preserves all 48 approved player bases and headshots in order', () => {
  const set = 'players-04d-v1'
  verifyApprovedFiles(set, '87bfe4d6d380768d639b836ce60de6d0dd7558bd07994dc66b570cee5719b608')
  const folder = 'docs/visual/approved/' + set
  const ids = Array.from('ABCDEF').flatMap((sheet) =>
    readdirSync(folder + '/' + sheet + '/frames').sort()
  )
  expect(ids).toEqual(Array.from({ length: 48 }, (_, i) => 'P' + (i + 17) + '.png'))
})

test('Creation and NPC casting share the approved character keys in gallery order', () => {
  verifyApprovedFiles(
    'interiors-08d-v5',
    'f88aaeb4b3c80c77560fb0c5a17a3489240fe05b636569b7f6558e60380c7929'
  )
  verifyApprovedFiles(
    'fusion-08e-v7',
    '7174f251bd687684f0af914c4561bd46a6b1ed8eae16f3e24ea750b4129b4c31'
  )
  verifyApprovedFiles('shared-08-v1', '8a5add395219cad669aad8db1878166593ab391245d029747bfccf53594d4c96')
  verifyApprovedFiles('ledger-08-v2', '1e075f54139ed0928ddfa6a59631ca2d9ef0664b448520bff4c0a055f3c4cc18')
  const reviewed = readFileSync('docs/visual/ledger-08-v2.sha256', 'utf8').split('\n')
  for (const file of ['Ledger-08.png', 'Portrait-08.png']) {
    expect(reviewed).toContain(digest('docs/visual/approved/ledger-08-v2/' + file) + '  ./' + file)
  }
  const keys = (dir: string) => {
    const { frames } = JSON.parse(readFileSync('docs/visual/' + dir + '/characters.json', 'utf8'))
    return frames.map((frame: { key: string }) => frame.key)
  }
  const players = Array.from('ABCDEF').flatMap((sheet) =>
    readdirSync('docs/visual/approved/players-04d-v1/' + sheet + '/frames')
      .sort()
      .map((file) => file.slice(0, -4))
  )
  expect(models).toEqual([
    ...keys('source-grid-128'),
    ...keys('approved/sheet-d'),
    ...players,
    ...keys('approved/shared-08-v1'),
    ...keys('approved/ledger-08-v2'),
  ])
})

test('08h preserves the 24 approved progression screens and four enlargements', () => {
  const set = 'progression-08h-v1'
  verifyApprovedFiles(set, '0416b8ea90bc5c282ddc509ec1c2474b77f483bb24df9b314965059497bf71f3')
  const reviewed = new Set(readFileSync('docs/visual/batch-08h-v1.sha256', 'utf8').split('\n'))
  const dir = 'docs/visual/approved/' + set
  expect(readdirSync(dir + '/frames')).toHaveLength(24)
  expect(readdirSync(dir + '/proofs')).toHaveLength(4)
  for (const row of readFileSync(dir + '/SHA256SUMS', 'utf8')
    .trim()
    .split('\n')) {
    expect(reviewed.has(row)).toBe(true)
  }
})

test('04d preserves the approved Gallery and initial Skill detail references', () => {
  verifyApprovedFiles(
    'interface-04d',
    '340f8d034bdbaf186afa7c4a16510d57141b096b04222e7840563073c516b20f'
  )
  expect(readdirSync('docs/visual/approved/interface-04d').sort()).toEqual([
    'Boulder-Strike.png',
    'Gallery.png',
    'Independent.png',
    'Rolled-Builds.png',
    'SHA256SUMS',
    'Skill.png',
    'Tag.png',
  ])
})

test('04d v5 preserves Rolled Builds and the Riverside frame geometry', () => {
  verifyApprovedFiles(
    'interface-04d-v5',
    '85727c8b08724ed68494b9a1bbc7998659c598e0035243ca12c52d51820aa2db'
  )
})

test('04d v6 preserves the approved Begin Journey Wealth strip and detail views', () => {
  verifyApprovedFiles(
    'interface-04d-v6',
    '9a57eb73bc8187cc4428ed2bc71a7e30fdd75a0ea0af2db9ba0a75c1a1453836'
  )
})

test('04e v1 preserves all 20 approved Party and Skill Management views', () => {
  const set = 'interface-04e-v1'
  verifyApprovedFiles(set, 'b96df36b63192c4f400148b320ed0c513039d6e9bb7bc19103cbb6b656ef40da')
  const views = readdirSync('docs/visual/approved/' + set).filter((file) => file.endsWith('.png'))
  expect(views).toHaveLength(20)
})

test('04f keeps the approved menus and excludes both intermediate Journey prompts', () => {
  const set = 'interface-04f-v3'
  verifyApprovedFiles(set, '61535e292c104123e638671530d32d58c35984d93f9423ccd639f5e53fc40b81')
  const views = readdirSync('docs/visual/approved/' + set).filter((file) => file.endsWith('.png'))
  expect(views).toHaveLength(22)
  expect(views).not.toContain('08-Resume.png')
  expect(views).not.toContain('11-New.png')
})

test('04f v4 preserves the approved direct Journey routes', () => {
  const set = 'interface-04f-v4'
  verifyApprovedFiles(set, '93aff4ecc18ad155260f72e61a05a55a60f24961bd8a218bfc79ea6133292399')
  expect(digest('docs/visual/approved/' + set + '/26-Begin-Journey.png')).toBe(
    digest('docs/visual/approved/interface-04d-v6/Rowan.png')
  )
})

test('Batch 05 preserves the approved movement and seven reference views', () => {
  verifyApprovedFiles('combat-05', '26c694aa1b0a16dc603b128abfff1ffda9649ddf09c118b2bddf6d04b1153653')
})

test('Enemy Study 01 preserves all 16 approved originals and their direct crops', () => {
  verifyApprovedFiles(
    'enemy-study-01',
    '053f10eeffe4fd39a8b9d927ad2df84327bbfdb802e38b9554fe1e86464c392c'
  )
})

test('Creature Study 02 v1 preserves only the six approved bases and their direct crops', () => {
  verifyApprovedFiles(
    'creature-study-02',
    'f44ae6b3478c71ec8aead19c139efd24474837500db76484c5d5e538c9b54894'
  )
  const folder = 'docs/visual/approved/creature-study-02/'
  const approved = ['17', '18', '20', '21', '22', '23']
  for (const group of ['frames', 'portraits']) {
    expect(
      readdirSync(folder + group)
        .map((file) => file.slice(0, 2))
        .sort()
    ).toEqual(approved)
  }
})

test('C24 preserves the approved Tidehouse Snail v2 and its direct portrait', () => {
  verifyApprovedFiles(
    'tidehouse-snail-v2',
    '11688981a691bd07abed63f374828211ee20a85ae8730ea976e1ec12d87eea11'
  )
})

test('Batch 06a retains the six approved stances and portraits from the review', () => {
  const set = 'cast-06a-v1'
  verifyApprovedFiles(set, 'ddd67b0859f870ca288ac9eb622b328fb24b607525cb4dfa93857f95202c5683')
  const reviewed = new Set(readFileSync('docs/visual/batch-06a-v1.sha256', 'utf8').split('\n'))
  for (const group of ['frames', 'portraits']) {
    const folder = 'docs/visual/approved/' + set + '/' + group
    const files = readdirSync(folder).sort()
    expect(files.map((file) => file.slice(0, 2))).toEqual(['A1', 'A4', 'B1', 'B2', 'B3', 'B4'])
    for (const file of files) {
      expect(reviewed.has(digest(folder + '/' + file) + '  ./' + group + '/' + file)).toBe(true)
    }
  }
})

test('retired assets stay out of active references, game files and releases even if renamed', () => {
  const retired = new Set(
    readFileSync(archive + '/retired.sha256', 'utf8')
      .trim()
      .split('\n')
      .map((line) => line.slice(0, 64))
  )
  expect(retired.has(digest(archive + '/original-design-sheet.png'))).toBe(true)
  const files = globSync('{src,public,dist,docs/visual/source-grid-128,docs/visual/approved}/**/*')
  expect(files.filter((file) => statSync(file).isFile() && retired.has(digest(file)))).toEqual([])
})

test('the title and old bookmarks open the same Journey menu with offline support', async ({ page }) => {
  for (const hash of ['', '#duel', '#encounters', '#journey']) {
    await page.goto('./' + hash)
    await expect(page.getByRole('button', { name: 'New Journey' })).toBeVisible()
    await expect(page.locator('.group-play,.explore-field')).toHaveCount(0)
  }
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)
  expect(scope).toBe(new URL('./', page.url()).href)
})
