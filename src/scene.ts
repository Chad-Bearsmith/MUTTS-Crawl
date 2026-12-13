import Phaser from 'phaser'
import { landscape, W, H, feet } from './landscape.ts'
import { sprite } from './art.ts'
import type { Side, State } from './engine.ts'
import type { MutableRefObject } from 'react'

export type Frame = { state: State; preview: number }
export function mount(el: HTMLElement, view: MutableRefObject<Frame>) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  class Causeway extends Phaser.Scene {
    units: Phaser.GameObjects.Image[] = []
    offset = [0, 0]
    last?: State
    create() {
      this.textures.addCanvas('bg', landscape())
      this.add.image(0, 0, 'bg').setOrigin(0)
      for (const i of [0, 1] as const) {
        for (const f of [0, 1, 2])
          this.textures.addCanvas('unit' + i + f, sprite(i ? 'frog' : 'rowan', f))
        this.add.ellipse(0, feet, 44, 6, 0x160f29, 0.7).setName('shadow' + i)
        this.units[i] = this.add
          .image(0, feet, 'unit' + i + '0')
          .setOrigin(0.5, 1)
          .setDepth(2)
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
    effect(i: Side, kind: string, value?: number) {
      const actor = this.units[i],
        x = actor.x
      if (kind === 'guard') {
        const ring = this.add
          .ellipse(x, feet - 17, 46, 42, 0x66e5ff, 0.3)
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
        .text(x, feet - 43, hit ? '−' + value : kind === 'miss' ? 'MISS' : '0', {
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
        y: feet - 65,
        alpha: 0,
        delay: 350,
        duration: 630,
        onComplete: () => popup.destroy(),
      })
      if (hit) {
        this.offset[i] = 6 * (i ? 1 : -1)
        for (let j = 0; j < 10; j++) {
          const shard = this.add.rectangle(x, feet - 16, 3, 2, j % 2 ? 0xffefaf : 0xff7034).setDepth(5)
          this.tweens.add({
            targets: shard,
            x: x + Math.cos(j * 4) * 30,
            y: feet - 16 + Math.sin(j * 4) * 23,
            alpha: 0,
            duration: 360,
            onComplete: () => shard.destroy(),
          })
        }
      }
    }
    update(t: number, dt: number) {
      const { state: s, preview } = view.current
      const pos = [s.actors[0].zone || preview, s.actors[1].zone || (preview === 4 ? 5 : 4)]
      for (const i of [0, 1] as const) {
        const unit = this.units[i],
          same = pos[0] === pos[1]
        const dest = (pos[i] - 0.5) * 96 + (same ? (i ? 21 : -21) : 0)
        const dx = dest - unit.x
        const moving = this.last && !still && Math.abs(dx) > 1
        const x = moving ? unit.x + dx * Math.min(1, dt / 74) : dest
        const bob = still ? 0 : Math.floor(t / (i ? 390 : 550)) % 2
        const flip = pos[0] > pos[1]
        this.offset[i] *= Math.pow(0.98, dt)
        unit.setTexture('unit' + i + (i && !still && t % 3400 < 100 ? 2 : bob)).setFlipX(flip)
        unit.setPosition(x, feet - bob - (moving ? Math.min(7, Math.abs(dx) * 0.17) : 0))
        unit.setAlpha(
          s.actors[i].damage >= s.actors[i].health * 3 ? 0.45 : i === 1 && !s.actors[i].zone ? 0.55 : 1
        )
        unit.setAngle(this.offset[i])
        const shadow = this.children.getByName('shadow' + i) as Phaser.GameObjects.Ellipse
        shadow.x = x
      }
      if (
        !still &&
        s !== this.last &&
        this.last &&
        s.commands.length === this.last.commands.length + 1
      ) {
        for (const e of s.events.slice(this.last.events.length)) {
          if (e.side === null) continue
          this.effect(e.side, e.kind, e.value)
          if (e.attack) {
            const unit = this.units[e.side],
              target = this.units[e.attack.target]
            if (e.attack.damage === 'Bludgeoning') {
              const arc = this.add
                .rectangle(target.x, feet - 25, 3, 27, 0xfffadc)
                .setAngle(45)
                .setDepth(4)
              this.tweens.add({
                targets: arc,
                y: feet - 8,
                alpha: 0,
                duration: 200,
                onComplete: () => arc.destroy(),
              })
              continue
            }
            const bolt = this.add
              .circle(unit.x, feet - 14, 4, 0xffe978)
              .setStrokeStyle(2, 0xff7222)
              .setDepth(3)
            this.tweens.add({
              targets: bolt,
              x: target.x,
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
