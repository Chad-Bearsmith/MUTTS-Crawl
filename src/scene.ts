import { elements, glyphs } from './bellwater.ts'
import Phaser from 'phaser'
import { castArt, figures, type ArtId } from './creatures.ts'
import { battlePixels, formation, feet, type Positions } from './formation.ts'
import type { Damage } from './skills.ts'
import { sprite } from './art.ts'
import { roster } from './independent.ts'
import { present, summons, getActor, defeated, type Unit, type State } from './engine.ts'
import type { MutableRefObject } from 'react'

export type Frame = { state: State; preview: number; source: Unit }
export function mount(el: HTMLElement, view: MutableRefObject<Frame>) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const resolution = () => battlePixels(el.getBoundingClientRect().width, window.devicePixelRatio)
  const initial = resolution()
  class Causeway extends Phaser.Scene {
    units = {} as Record<Unit, Phaser.GameObjects.Image>
    offset = {} as Record<Unit, number>
    poses = new Map<Unit, { frame: number; until: number }>()
    last?: State
    marker!: Phaser.GameObjects.Graphics
    appearances = castArt()
    texture(id: ArtId, pose = 0) {
      const key = id + '-' + pose
      if (!this.textures.exists(key)) {
        const texture = this.textures.addCanvas(key, sprite(id, pose))!
        texture.setFilter(Phaser.Textures.FilterMode.LINEAR)
      }
      return key
    }
    create() {
      const resize = () => {
        const { width, height, zoom } = resolution()
        if (this.scale.width !== width) this.scale.resize(width, height)
        this.cameras.main.setOrigin(0, 0).setZoom(zoom)
        // Average source detail once at the actual display density. Low quality
        // sampling skips individual outline pixels on the smallest phones.
        this.game.canvas.getContext('2d')!.imageSmoothingQuality = 'medium'
      }
      resize()
      const observer = new ResizeObserver(resize)
      observer.observe(el)
      window.addEventListener('resize', resize)
      this.events.once('destroy', () => {
        observer.disconnect()
        window.removeEventListener('resize', resize)
      })
      // A brass pointer follows the acting sprite even when a whole party shares a zone.
      this.marker = this.add.graphics().setDepth(5)
      for (let y = 0; y < 7; y++) {
        this.marker.fillStyle(0x1b142a).fillRect(-7 + y, y, 15 - 2 * y, 3)
      }
      for (let y = 0; y < 7; y++) {
        this.marker.fillStyle(y < 2 ? 0xfff9c2 : 0xffc557).fillRect(-6 + y, y + 1, 13 - 2 * y, 1)
      }
      for (const id of [0, 1, ...roster] as const) {
        this.offset[id] = 0
        this.add.ellipse(0, feet, 44, 6, 0x160f29, 0.66).setName('shadow' + id)
        this.units[id] = this.add.image(0, feet, '__DEFAULT').setOrigin(0.5, 1).setVisible(false)
      }
      if (!still)
        for (let i = 0; i < 36; i++) {
          const petal = i % 3 === 0
          const x = petal ? 345 + ((i * 29) % 134) : 42 + ((i * 127) % 390)
          const y = petal ? 20 + ((i * 19) % 45) : 113 + ((i * 7) % 31)
          const mote = this.add.rectangle(x, y, petal ? 2 : 5, 1, petal ? 0xffc0ff : 0xffde9d, 0.75)
          this.tweens.add({
            targets: mote,
            x: x - (petal ? 58 : 7),
            y: y + (petal ? 88 : 0),
            alpha: 0,
            angle: petal ? 190 : 0,
            duration: (petal ? 3800 : 700) + (i % 7) * 117,
            repeat: -1,
            delay: i * 105,
          })
        }
    }
    projectile(damage: Damage) {
      if (this.textures.exists(damage)) return damage
      const c = document.createElement('canvas')
      c.width = c.height = 16
      const ctx = c.getContext('2d')!
      const path = new Path2D(glyphs[damage])
      ctx.translate(2, 2)
      ctx.lineWidth = 3
      ctx.strokeStyle = '#281332'
      ctx.stroke(path)
      ctx.fillStyle = elements[damage].shade
      ctx.fill(path, 'evenodd')
      ctx.translate(0, -1)
      ctx.fillStyle = elements[damage].color
      ctx.fill(path, 'evenodd')
      this.textures.addCanvas(damage, c)
      return damage
    }
    cast(i: Unit, to: Unit, damage: Damage) {
      const unit = this.units[i],
        target = this.units[to]
      this.poses.set(i, { frame: 1, until: this.time.now + 380 })
      const x = target.x,
        y = target.y - target.displayHeight * 0.45
      const ink = elements[damage]
      if (damage === 'Bludgeoning') {
        const arc = this.add
          .rectangle(x, y - 10, 4, 34, 0xfffadc)
          .setAngle(45)
          .setDepth(4)
        this.tweens.add({
          targets: arc,
          y: y + 8,
          alpha: 0,
          duration: 210,
          onComplete: () => arc.destroy(),
        })
        return
      }
      const direction = Math.sign(x - unit.x)
      const launch = unit.x + direction * unit.displayWidth * 0.32
      const start = unit.y - unit.displayHeight * 0.57
      const bolt = this.add.image(launch, start, this.projectile(damage)).setDepth(5)
      this.tweens.add({
        targets: bolt,
        x,
        y,
        duration: 225,
        onUpdate: () => {
          const spark = this.add
            .rectangle(bolt.x, bolt.y, 6, 6, parseInt(ink.shade.slice(1), 16))
            .setDepth(4)
          this.tweens.add({
            targets: spark,
            scale: 0.1,
            alpha: 0,
            y: spark.y - 6,
            duration: 145,
            onComplete: () => spark.destroy(),
          })
        },
        onComplete: () => bolt.destroy(),
      })
    }
    effect(i: Unit, kind: string, value?: number, fell = false) {
      const actor = this.units[i],
        x = actor.x
      if (kind === 'guard') {
        this.poses.set(i, { frame: 2, until: this.time.now + 455 })
        const ring = this.add
          .polygon(
            x,
            actor.y - actor.displayHeight * 0.45,
            [0, 6, 20, 0, 40, 6, 40, 23, 34, 33, 20, 42, 6, 33, 0, 23],
            0x43ddff,
            0.38
          )
          .setStrokeStyle(2, 0xabfffe)
          .setDepth(4)
        this.tweens.add({
          targets: ring,
          alpha: 0,
          scale: 1.3,
          duration: 510,
          onComplete: () => ring.destroy(),
        })
      }
      if (kind !== 'hit' && kind !== 'miss') return
      const hit = kind === 'hit' && value
      const top = Math.max(79, actor.y - actor.displayHeight * 0.75)
      const popup = this.add
        .text(x, top, hit ? '−' + value : kind === 'miss' ? 'MISS' : '0', {
          fontFamily: '"Jersey 10"',
          fontSize: '17px',
          color: hit ? '#ffda83' : '#ffffff',
          stroke: '#19162b',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(6)
      this.tweens.add({
        targets: popup,
        y: top - 26,
        alpha: 0,
        delay: 350,
        duration: 630,
        onComplete: () => popup.destroy(),
      })
      if (hit) {
        this.offset[i] = 6 * (figures[this.appearances[i]].facesLeft !== actor.flipX ? 1 : -1)
        if (fell) this.summon(i, false)
        for (let j = 0; j < 10; j++) {
          const shard = this.add
            .rectangle(x, actor.y - actor.displayHeight * 0.4, 3, 2, j % 2 ? 0xffefaf : 0xff7034)
            .setDepth(5)
          this.tweens.add({
            targets: shard,
            x: x + Math.cos(j * 4) * 30,
            y: actor.y - actor.displayHeight * 0.4 + Math.sin(j * 4) * 23,
            alpha: 0,
            duration: 360,
            onComplete: () => shard.destroy(),
          })
        }
      }
    }
    summon(id: Unit, arriving: boolean) {
      const { x, y } = this.units[id]
      for (let j = 0; j < 12; j++) {
        const dx = Math.cos((j * Math.PI) / 6) * 18,
          dy = Math.sin((j * Math.PI) / 6) * 12
        const spark = this.add
          .rectangle(
            x + (arriving ? dx : 0),
            y - 10 + (arriving ? dy : 0),
            2,
            3,
            j % 3 ? 0x7bfff5 : 0xffdd80
          )
          .setDepth(4)
        this.tweens.add({
          targets: spark,
          x: x + (arriving ? 0 : dx),
          y: y - 10 + (arriving ? 0 : dy),
          angle: 135,
          alpha: 0,
          duration: 380,
          onComplete: () => spark.destroy(),
        })
      }
    }
    update(_t: number, dt: number) {
      const { state: s, preview, source } = view.current
      const pos = {} as Positions
      pos[0] = s.actors[0].zone || preview
      pos[1] = s.actors[1].zone || (preview === 4 ? 5 : 4)
      for (const id of roster) pos[id] = present(s, id) ? getActor(s, id).zone || preview : 0
      if (!this.last || this.last.seed !== s.seed || !!this.last.builds !== !!s.builds)
        this.appearances = castArt(s.builds && s.seed)
      const slots = formation(pos, this.appearances)
      for (const i of [0, 1, ...roster] as const) {
        const unit = this.units[i]
        const shadow = this.children.getByName('shadow' + i) as Phaser.GameObjects.Ellipse
        const visible = !!pos[i]
        const entering = !unit.visible
        shadow.setVisible(visible)
        unit.setVisible(visible)
        if (!visible) continue
        const actor = getActor(s, i)
        const slot = slots[i]!
        const dest = slot.x
        const dx = dest - shadow.x
        const ease = this.last && !entering && !still ? Math.min(1, dt / 74) : 1
        const moving = ease < 1 && Math.abs(dx) > 1
        const x = moving ? shadow.x + dx * ease : dest
        const art = this.appearances[i]
        const figure = figures[art]
        const left = i === 1 ? pos[1] >= pos[0] : pos[i] > pos[1]
        const flip = left !== figure.facesLeft
        this.offset[i] *= Math.pow(0.98, dt)
        const cue = this.poses.get(i)
        const pose = cue && cue.until > this.time.now ? cue.frame : 0
        const icon = this.texture(art, pose)
        const leap = moving ? Math.min(7, Math.abs(dx) * 0.17) : 0
        unit
          .setTexture(icon)
          .setFlipX(flip)
          .setDepth(figure.size.airborne ? 3 : 2)
        const scale = Math.min(slot.width / unit.width, slot.height / unit.height)
        // Only an actual game event can displace the fixed stance.
        const forward = left ? -1 : 1
        const strike = pose === 1 && cue ? Math.sin((Math.PI * (cue.until - this.time.now)) / 380) : 0
        const down = defeated(actor)
        unit.setScale(scale)
        unit.setPosition(x + forward * strike * 7, slot.y - leap)
        unit.setAlpha(down ? 0.45 : i === 1 && !actor.zone ? 0.55 : 1)
        unit.setAngle(Math.abs(this.offset[i]) < 0.05 ? 0 : this.offset[i])
        shadow.setPosition(x, feet).setDisplaySize(slot.width * 0.8, figure.size.airborne ? 3 : 6)
      }

      const indicate = [
        'deploy',
        'turn',
        'react',
        'late',
        'counter',
        'counterLate',
        'critical',
        'loss',
      ].includes(s.phase)
      const active = this.units[source]
      this.marker.setVisible(indicate && active.visible)
      if (indicate && active.visible) {
        const under = slots[source]!.pointerBelow
        this.marker.setScale(1, under ? -1 : 1)
        this.marker.setPosition(active.x, under ? feet + 10 : active.y - active.displayHeight - 11)
      }
      if (
        !still &&
        s !== this.last &&
        this.last &&
        s.commands.length === this.last.commands.length + 1
      ) {
        const cmd = s.commands.at(-1)
        const change = summons(this.last).find((x) => x.cmd === cmd)
        if (s.phase === 'turn' && change) this.summon(change.id, present(s, change.id))
        const events = s.events.slice(this.last.events.length)
        const launched = events.some((e) => e.attack)
        for (const { side, kind, value, attack } of events) {
          if (side === null) continue
          if (attack) this.cast(side, attack.target, attack.damage)
          if (launched && (kind === 'hit' || kind === 'miss')) {
            const fell = defeated(getActor(s, side))
            this.time.delayedCall(225, () => this.effect(side, kind, value, fell))
          } else if (kind !== 'guard' || (this.last.phase !== 'late' && !this.last.pending?.late))
            this.effect(side, kind, value)
        }
      }
      this.last = s
    }
  }
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: el,
    width: initial.width,
    height: initial.height,
    transparent: true,
    scene: Causeway,
    pixelArt: true,
    roundPixels: true,
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    fps: { target: 30, forceSetTimeOut: true },
  })
  return () => game.destroy(true)
}
