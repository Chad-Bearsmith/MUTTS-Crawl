import { elements } from './bellwater.ts'
import Phaser from 'phaser'
import { landscape, W, H, feet } from './landscape.ts'
import { sprite } from './art.ts'
import { roster } from './independent.ts'
import { present, summons, getActor, threshold, type Unit, type State } from './engine.ts'
import type { MutableRefObject } from 'react'

export type Frame = { state: State; preview: number; source: Unit }
export function mount(el: HTMLElement, view: MutableRefObject<Frame>) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  class Causeway extends Phaser.Scene {
    units = {} as Record<Unit, Phaser.GameObjects.Image>
    offset = {} as Record<Unit, number>
    last?: State
    marker!: Phaser.GameObjects.Graphics
    create() {
      this.textures.addCanvas('bg', landscape())
      this.add.image(0, 0, 'bg').setOrigin(0)
      // A brass pointer follows the acting sprite even when a whole party shares a zone.
      this.marker = this.add.graphics().setDepth(5)
      for (let y = 0; y < 7; y++) {
        this.marker.fillStyle(0x1b142a).fillRect(-7 + y, y, 15 - 2 * y, 3)
      }
      for (let y = 0; y < 7; y++) {
        this.marker.fillStyle(y < 2 ? 0xfff9c2 : 0xffc557).fillRect(-6 + y, y + 1, 13 - 2 * y, 1)
      }
      for (const i of [0, 1] as const) {
        this.offset[i] = 0
        for (const f of [0, 1, 2])
          this.textures.addCanvas('unit' + i + f, sprite(i ? 'frog' : 'rowan', f))
        this.add.ellipse(0, feet, 44, 6, 0x160f29, 0.7).setName('shadow' + i)
        this.units[i] = this.add
          .image(0, feet, 'unit' + i + '0')
          .setOrigin(0.5, 1)
          .setDepth(2)
      }
      for (const id of roster) for (const f of [0, 1, 2]) this.textures.addCanvas(id + f, sprite(id, f))
      for (const id of roster) {
        this.offset[id] = 0
        this.add.ellipse(0, feet, 22, 4, 0x160f29, 0.6).setName('shadow' + id)
        this.units[id] = this.add
          .image(0, feet, id + '0')
          .setOrigin(0.5, 1)
          .setDepth(3)
          .setVisible(false)
      }
      if (!still)
        for (let i = 0; i < 44; i++) {
          const x = (i * 127) % 480,
            y = 53 + ((i * 43) % 120)
          const mote = this.add.rectangle(x, y, i % 3 ? 1 : 2, 1, i % 2 ? 0xffe178 : 0xff95ad)
          this.tweens.add({
            targets: mote,
            x: x + 16,
            y: y - 9,
            alpha: 0,
            duration: 1500 + (i % 7) * 230,
            yoyo: true,
            repeat: -1,
            delay: i * 61,
          })
        }
    }
    effect(i: Unit, kind: string, value?: number) {
      const actor = this.units[i],
        x = actor.x
      if (kind === 'guard') {
        const ring = this.add
          .ellipse(x, actor.y - 17, 46, 42, 0x66e5ff, 0.3)
          .setStrokeStyle(2, 0xacfaff)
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
      const popup = this.add
        .text(x, actor.y - 43, hit ? '−' + value : kind === 'miss' ? 'MISS' : '0', {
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
        y: actor.y - 65,
        alpha: 0,
        delay: 350,
        duration: 630,
        onComplete: () => popup.destroy(),
      })
      if (hit) {
        this.offset[i] = 6 * (i ? 1 : -1)
        for (let j = 0; j < 10; j++) {
          const shard = this.add
            .rectangle(x, actor.y - 16, 3, 2, j % 2 ? 0xffefaf : 0xff7034)
            .setDepth(5)
          this.tweens.add({
            targets: shard,
            x: x + Math.cos(j * 4) * 30,
            y: actor.y - 16 + Math.sin(j * 4) * 23,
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
    update(t: number, dt: number) {
      const { state: s, preview, source } = view.current
      const pos = {} as Record<Unit, number>
      pos[0] = s.actors[0].zone || preview
      pos[1] = s.actors[1].zone || (preview === 4 ? 5 : 4)
      for (const id of roster) pos[id] = present(s, id) ? getActor(s, id).zone || preview : 0
      const both = pos[0] === pos[1]
      // Stack sprites within a single zone. These offsets have no bearing on range.
      for (const i of [0, 1, ...roster] as const) {
        const unit = this.units[i]
        const shadow = this.children.getByName('shadow' + i) as Phaser.GameObjects.Ellipse
        const visible = !!pos[i]
        const entering = !unit.visible
        shadow.setVisible(visible)
        unit.setVisible(visible)
        if (!visible) continue
        const actor = getActor(s, i)
        const friends = roster.filter((id) => pos[id] === pos[i])
        const hero = pos[i] === pos[0],
          foe = pos[i] === pos[1]
        const packed = hero && foe
        const ground = !packed && friends.includes('pip')
        const above = friends.filter((id) => !ground || id !== 'pip')
        const shift =
          typeof i === 'number'
            ? both
              ? i
                ? 21
                : -21
              : ground
                ? i
                  ? 13
                  : -13
                : 0
            : ground && i === 'pip'
              ? hero
                ? 23
                : foe
                  ? -24
                  : 0
              : (above.indexOf(i) - (above.length - 1) / 2) * 29
        const dest = (pos[i] - 0.5) * 96 + shift
        const dx = dest - unit.x
        const moving = this.last && !entering && !still && Math.abs(dx) > 1
        const x = moving ? unit.x + dx * Math.min(1, dt / 74) : dest
        const bob = still ? 0 : Math.floor(t / (i ? 390 : 550)) % 2
        const lift = typeof i === 'number' || (ground && i === 'pip') ? 0 : (hero || foe ? 39 : 20) + bob
        const flip = typeof i === 'string' ? pos[i] > pos[1] : pos[0] > pos[1]
        this.offset[i] *= Math.pow(0.98, dt)
        unit
          .setTexture(
            (typeof i === 'string' ? i : 'unit' + i) + (i && !still && t % 3400 < 100 ? 2 : bob)
          )
          .setFlipX(flip)
        unit.setPosition(x, feet - lift - bob - (moving ? Math.min(7, Math.abs(dx) * 0.17) : 0))
        unit.setAlpha(actor.damage >= threshold(actor) ? 0.45 : i === 1 && !actor.zone ? 0.55 : 1)
        unit.setAngle(this.offset[i])
        shadow.x = x
      }
      const acting = this.units[source]
      const indicate =
        s.phase === 'turn' ||
        s.phase === 'react' ||
        s.phase === 'late' ||
        s.phase === 'critical' ||
        s.phase === 'loss'
      this.marker.setVisible(indicate && acting.visible)
      if (indicate && acting.visible) {
        const stacked = roster.some(
          (id) => id !== source && pos[id] === pos[source] && this.units[id].y < acting.y - 10
        )
        // Grounded units have little space above their heads under a flying companion.
        const under = stacked && (typeof source === 'number' || acting.y > feet - 8)
        this.marker.setScale(1, under ? -1 : 1)
        this.marker.setPosition(acting.x, under ? feet + 9 : acting.y - acting.height - 11)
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
        for (const e of s.events.slice(this.last.events.length)) {
          if (e.side === null) continue
          this.effect(e.side, e.kind, e.value)
          if (e.attack) {
            const unit = this.units[e.side],
              target = this.units[e.attack.target]
            if (e.attack.damage === 'Bludgeoning') {
              const arc = this.add
                .rectangle(target.x, target.y - 25, 3, 27, 0xfffadc)
                .setAngle(45)
                .setDepth(4)
              this.tweens.add({
                targets: arc,
                y: target.y - 8,
                alpha: 0,
                duration: 200,
                onComplete: () => arc.destroy(),
              })
              continue
            }
            const ink = elements[e.attack.damage]
            const bolt = this.add
              .circle(unit.x, unit.y - 14, 4, parseInt(ink.color.slice(1), 16))
              .setStrokeStyle(2, parseInt(ink.shade.slice(1), 16))
              .setDepth(3)
            this.tweens.add({
              targets: bolt,
              x: target.x,
              y: target.y - 14,
              duration: 210,
              onComplete: () => bolt.destroy(),
            })
          }
        }
      }
      this.last = s
    }
  }
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: el,
    width: W,
    height: H,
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
