import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { figures, hillsFiles, kilnFiles, belfryFiles } from '../exploration/masters.ts'
import { tx, ty } from '../world/scale.ts'
import { Y } from '../dungeon/layout.ts'
import { area } from '../world/travel.ts'
import type { Journey } from './journey.ts'
import { drawCompactPortrait } from '../../scripts/sprites/portrait.ts'
import { cssColor, panelPalette, type PanelTheme } from '../../scripts/sprites/palette.ts'
import { body, title } from '../exploration/type.js'
import plaza from '../../docs/visual/approved/environments/riverside-plaza-C4.png'
import hills from '../../docs/visual/approved/environments/windmill-hills-H9.png'
import kiln from '../../docs/visual/approved/environments/sunken-kiln-K3.png'
import belfry from '../../docs/visual/approved/environments/flooded-belfry-F3.png'
import ferry from '../../docs/visual/approved/fields-06c-v5/bellwater-causeway-W17.png'
import autumn from '../../docs/visual/approved/fields-06c-v5/bellwater-causeway-W18.png'
import forge from '../../docs/visual/approved/fields-06c-v3/ember-foundry-E7.png'
import ferryLeather from '../../docs/visual/approved/fields-06c-v5/Ferry-Crossing-leather.png'
import autumnLeather from '../../docs/visual/approved/fields-06c-v5/Autumn-Weir-leather.png'
import plazaLeather from '../../docs/visual/production/Riverside-Plaza-leather.png'
import forgeLeather from '../../docs/visual/production/Ember-Foundry-leather.png'
import mill from '../../docs/visual/approved/mill-town-08b-v3/Mill-Yard.png'
import steps from '../../docs/visual/approved/bellwater-08a-v3/Bell-Steps.png'
import crossing from '../../docs/visual/approved/interface-04c-v5/Crossing.png'

const rooms = import.meta.glob('../../docs/visual/approved/daylight-08g-v1/art/*.png', {
  eager: true,
  import: 'default',
}) as Record<string, string>
const art: Record<PanelTheme, [string, string]> = {
  'Riverside-Plaza': [plaza, plazaLeather],
  'Windmill-Hills': [hills, hillsFiles.leather],
  'Autumn-Weir': [autumn, autumnLeather],
  'Ferry-Crossing': [ferry, ferryLeather],
  'Flooded-Belfry': [belfry, belfryFiles.leather],
  'Sunken-Kiln': [kiln, kilnFiles.leather],
  'Ember-Foundry': [forge, forgeLeather],
}
function region(j?: Journey): PanelTheme {
  if (j?.dungeon) return j.dungeon.kiln ? 'Sunken-Kiln' : 'Flooded-Belfry'
  if (j?.place === 'world') {
    const plan = j.world.terrain?.[j.world.fighting ?? -1]
    if (plan) return plan.place.replaceAll(' ', '-') as PanelTheme
    const sites = area(j).sites
    const site = sites[j.world.fighting ?? -1]
    const stage = j.battle?.stage
    if (stage === 'causeway' && site)
      return (
        area(j).atlas
          ? sites.some(
              (s) =>
                s.art === 5 &&
                Math.abs(ty(s.pos) - ty(site.pos)) <= 6 &&
                Math.abs(tx(s.pos) - tx(site.pos)) < 14
            )
          : Math.abs(Y(site.pos) - Y(sites.find((s) => s.name === 'Lantern Weir')!.pos)) <= 4
      )
        ? 'Autumn-Weir'
        : 'Ferry-Crossing'
    if (stage === 'forge') return 'Ember-Foundry'
    if (stage !== 'bellwater') return 'Windmill-Hills'
  }
  return (j?.world.town ?? 0) % 2 ? 'Windmill-Hills' : 'Riverside-Plaza'
}
const Theme = createContext<PanelTheme>('Riverside-Plaza')
export function Frame({ j, children, theme }: { j?: Journey; children: ReactNode; theme?: PanelTheme }) {
  const t = theme ?? region(j),
    [field, leather] = art[t],
    p = panelPalette(t)
  const style: Record<string, string> = {
    '--leather': 'url("' + leather + '")',
    '--field': 'url("' + field + '")',
    '--crossing': 'url("' + crossing + '")',
  }
  for (const [key, ramp] of Object.entries(p))
    ramp.forEach((c: number, i: number) => (style['--' + key + i] = cssColor(c)))
  return (
    <Theme.Provider value={t}>
      <div className="play" data-theme={t} style={style as CSSProperties}>
        {children}
      </div>
    </Theme.Provider>
  )
}
export function Portrait({ id, enemy = false }: { id: string; enemy?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null),
    theme = useContext(Theme)
  useLayoutEffect(() => {
    const [url, sx, sy] = figures[id],
      image = new Image()
    const ctx = ref.current!.getContext('2d')!
    ctx.clearRect(0, 0, 72, 72)
    image.onload = () =>
      drawCompactPortrait(ctx, image, 0, theme, { x: 0, sx, sy, enemy, mirror: enemy })
    image.src = url
    return () => {
      image.onload = null
    }
  }, [id, theme, enemy])
  return <canvas ref={ref} className="portrait" width={72} height={72} aria-hidden />
}
export function Person({
  id,
  x,
  y,
  left = false,
}: {
  id: string
  x: number
  y: number
  left?: boolean
}) {
  return (
    <span
      className="person"
      style={{
        left: (x - 64) / 2 + 'rem',
        top: (y - 125) / 2 + 'rem',
        transform: left ? 'scaleX(-1)' : undefined,
      }}
    >
      <img src={figures[id][0]} alt="" />
    </span>
  )
}
export function Stage({ j, page, children }: { j: Journey; page?: string; children?: ReactNode }) {
  const town = j.place === 'town',
    h = j.world.town % 2,
    r = j.residents[j.world.town]
  const room = page === 'Party' ? 'Rest' : page
  const src =
    town &&
    (rooms[
      '../../docs/visual/approved/daylight-08g-v1/art/' +
        (h ? 'Mill' : 'Bellwater') +
        '-' +
        room +
        '.png'
    ] ||
      (h ? mill : steps))
  const resident =
    page === 'Market' ? r.market : page === 'Flaws' ? r.flaws : page === 'Fusion' ? r.fusion : undefined
  return (
    <section
      className={'scene' + (page === 'Party' ? ' compact' : '')}
      style={src ? { backgroundImage: 'url("' + src + '")' } : {}}
    >
      {page !== 'Party' && <Person id={j.identity.model} x={town ? 211 : 340} y={489} />}
      {resident && <Person id={resident} x={346} y={492} left />}
      {children}
    </section>
  )
}
type Face = Record<string, { rows: number[]; w: number }>
// Same two bitmap faces as the map, with a live text fallback for names outside the font.
export function Label({
  children: s,
  big = false,
  max = 120,
}: {
  children: string
  big?: boolean
  max?: number
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const chars = [...s]
  const glyphs = (font: Face) => chars.map((ch) => font[ch] ?? (body as Face)[ch])
  const width = (g: ReturnType<typeof glyphs>) => g.reduce((n, c) => n + (c?.w ?? 0) + 1, 0)
  let g = glyphs(big ? title : body)
  if (width(g) > max) g = glyphs(body)
  const w = width(g),
    h = Math.max(1, ...g.map((c) => c?.rows.length ?? 0)) + 1
  const plain = !w || w > max || g.some((c) => !c)
  useLayoutEffect(() => {
    if (!ref.current) return
    const c = ref.current.getContext('2d')!
    c.clearRect(0, 0, w, h)
    for (const offset of [1, 0]) {
      c.fillStyle = offset ? '#160e20' : getComputedStyle(ref.current).color
      let x = 0
      for (const glyph of g) {
        glyph.rows.forEach((bits, y) => {
          for (let i = 0; i < glyph.w; i++)
            if (bits & (1 << (glyph.w - i - 1))) c.fillRect(x + i + offset, y + offset, 1, 1)
        })
        x += glyph.w + 1
      }
    }
  })
  return plain ? (
    <span className="fallback">{s}</span>
  ) : (
    <span className="bitmap">
      <canvas
        aria-hidden
        ref={ref}
        width={w}
        height={h}
        style={{ width: w + 'rem', height: h + 'rem' }}
      />
      <span>{s}</span>
    </span>
  )
}
export function Rail({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="rail leather">
      <h2>
        <Label big>{heading}</Label>
      </h2>
      {children}
    </section>
  )
}
// The compact card reserves the same two lines, meter and balance in every scene.
function splitLabel(name: string, max: number) {
  const chars = Array.from(name)
  const width = (part: string[]) =>
    part.reduce((n, ch) => n + ((body as Face)[ch]?.w ?? Infinity) + 1, 0)
  if (width(chars) <= max) return [name]
  let i = chars.length - 1
  while (i > 0 && width(chars.slice(0, i)) > max) i--
  const space = chars.lastIndexOf(' ', i)
  if (space > 0 && width(chars.slice(space + 1)) <= max) i = space
  const tail = chars.slice(i).join('').trimStart()
  if (!i || width([...tail]) > max) return [name]
  return [chars.slice(0, i).join(''), tail]
}

export function StackedLabel({
  children,
  max,
  big = false,
}: {
  children: string
  max: number
  big?: boolean
}) {
  const lines = splitLabel(children, max)
  return (
    <strong className={'stacked' + (lines.length > 1 ? ' wrapped' : '')} aria-label={children}>
      {lines.map((line, i) => (
        <Label key={i} big={big && lines.length === 1} max={max}>
          {line}
        </Label>
      ))}
    </strong>
  )
}

export function Vitals({
  name,
  damage,
  threshold,
  effects = 0,
}: {
  name: string
  damage: number
  threshold: number
  effects?: number
}) {
  return (
    <span className="card-stats">
      <StackedLabel max={80} big>
        {name}
      </StackedLabel>
      <span className="meter">
        <i style={{ width: Math.min(100, (damage * 100) / (threshold || 1)) + '%' }} />
      </span>
      <span className="card-total">
        <Label>{damage + ' / ' + threshold}</Label>
        {effects > 0 && <em aria-label={effects + ' active effects'}>{effects}</em>}
      </span>
    </span>
  )
}

export function Header({ j }: { j: Journey }) {
  const u = j.party.field[0]
  const state = u.defeated ? 'danger' : u.damage ? 'hurt' : 'healthy'
  return (
    <div className="status-card">
      <div className="card-face">
        <Portrait id={j.identity.model} />
        <Vitals name={j.identity.name} damage={u.damage} threshold={u.threshold} />
      </div>
      <div className={'balance ' + state}>
        <Label max={62}>{u.defeated ? 'Defeated' : u.damage ? 'Wounded' : 'Not Wounded'}</Label>
        <Label max={53}>{j.party.wealth + (j.party.wealth < 1000 ? ' Wealth' : '')}</Label>
      </div>
    </div>
  )
}
