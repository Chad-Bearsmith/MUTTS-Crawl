import { tagText, thresholdText } from './tagText.ts'
import { boundLabel, type Flaw } from './rules/flaws.ts'
import { lookup, quote, conditions } from './rules/library.ts'
import type { Condition } from './rules/conditions.ts'
import { useId, useRef } from 'react'

import { definition, describe, describeIndependent } from './descriptions.ts'
import type { Skill, Passive, flaws } from './skills.ts'

// Native popovers stay above the battlefield and inside a modal's top layer.
// Reading a Skill or a Tag never dispatches a combat command.
export function Tip({ label, help, tag = false }: { label: string; help: string; tag?: boolean }) {
  const id = useId()
  const box = useRef<HTMLSpanElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  function hide() {
    box.current?.hidePopover()
  }
  function show() {
    const el = box.current!
    const rotated = document.documentElement.hasAttribute('data-rotated')
    const bounds = (node: Element) => {
      const b = node.getBoundingClientRect()
      return rotated
        ? {
            left: b.top,
            top: -b.right,
            bottom: -b.left,
            right: b.bottom,
            width: b.height,
            height: b.width,
          }
        : b
    }
    const r = bounds(trigger.current!)
    const windowNode = trigger.current!.closest('.game-window')
    const frame = windowNode && bounds(windowNode)
    const scale = frame ? frame.width / 960 : 1
    const left = (frame?.left ?? 0) + 8
    const right = (frame?.right ?? innerWidth) - 8
    const bottom = (frame?.bottom ?? innerHeight) - 6
    const header = trigger.current!.closest('dialog')?.querySelector('header')
    const head = Math.max((frame?.top ?? 0) + 6, header ? bounds(header).bottom + 2 : -Infinity)
    document.querySelectorAll<HTMLElement>('.tip:popover-open').forEach((other) => {
      if (other !== el) other.hidePopover()
    })
    el.style.maxWidth = (right - left) / scale + 'px'
    el.style.maxHeight = `min(189rem, ${(bottom - head) / scale}px)`
    el.showPopover()
    const { width, height } = bounds(el)
    const x = Math.max(left, Math.min(right - width, r.left + (r.width - width) / 2))
    const top = r.top - height - 5 >= head ? r.top - height - 5 : r.bottom + 5
    const y = Math.max(head, Math.min(bottom - height, top))
    el.style.left = (rotated ? -y : x) + 'px'
    el.style.top = (rotated ? x : y) + 'px'
  }
  return (
    <>
      <button
        type="button"
        ref={trigger}
        aria-describedby={id}
        className={tag ? 'tag' : 'skill-name'}
        // A new dialog can appear under a stationary pointer. Wait for
        // actual movement so its first tooltip cannot cover a command.
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' && !box.current?.matches(':popover-open')) show()
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') hide()
        }}
        onFocus={show}
        onClick={show}
        onBlur={hide}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && box.current?.matches(':popover-open')) {
            e.preventDefault()
            e.stopPropagation()
            hide()
          }
        }}
      >
        {label}
      </button>
      <span popover="manual" ref={box} role="tooltip" className="tip" id={id}>
        <strong>{label}</strong>
        {help}
      </span>
    </>
  )
}
export function TagLine({ list }: { list: readonly string[] }) {
  return (
    <span className="tag-line">
      {list.map((t) => {
        const rule = definition(t)
        return <Tip key={t} tag label={'[' + t + ']'} help={rule.text + ' (' + rule.cost + ' BP)'} />
      })}
    </span>
  )
}
export function SkillInfo({ skill: k, extra }: { skill: Skill | Passive; extra?: string }) {
  return (
    <div className="skill-info">
      <div className="skill-label">
        <Tip label={k.name} help={describe(k) + ' ' + k.bp + ' BP.'} />
        <span>{'magnitude' in k ? 'Magnitude ' + k.magnitude : k.total}</span>
        {extra && <small>{extra}</small>}
      </div>
      <TagLine list={k.list} />
    </div>
  )
}
export function IndependentInfo({
  name,
  body,
}: {
  name: string
  body: { health: number; list: string[]; bp: number }
}) {
  return (
    <div className="skill-info">
      <div className="skill-label">
        <Tip label={name} help={describeIndependent(body.list, body.health)} />
        <span>{body.health}</span>
        <small>{body.bp} BP</small>
      </div>
      <TagLine list={body.list} />
    </div>
  )
}
export function UniversalInfo({ health, stamina }: { health: number; stamina: number }) {
  return (
    <div className="universals">
      <Tip
        label={'Health ' + health}
        help="This Universal Skill sets your Defeat Threshold at three times its Skill Total. Roll Health to attempt recovery from Defeat."
      />
      <Tip
        label={'Stamina ' + stamina}
        help="Roll this Universal Skill for Initiative and Action Points. Its Skill Total divided by 10, rounded up, sets the Action Point Threshold."
      />
      <TagLine list={['Universal']} />
    </div>
  )
}

export function FlawInfo({ flaw: f }: { flaw: (typeof flaws)[number] }) {
  const funding = 'No bonus BP.'
  const tag = definition(f.bane === 'Hinder Initiative' ? 'Hinder Initiative' : 'Hinder X')
  return (
    <div className="skill-info">
      <div className="skill-label">
        <Tip label={f.name} help={f.description + ' ' + funding} />
      </div>
      <span className="tag-line">
        <Tip tag label="[Flaw]" help={definition('Flaw').text} />
        <Tip tag label={'[' + f.bane + ']'} help={f.description + ' ' + tag.cost + ' Flaw Points.'} />
      </span>
      <p>
        Static Magnitude {f.magnitude} · {f.points} Flaw Points. {f.description} {funding}
      </p>
    </div>
  )
}

export function BuildFlaws({ flaws, current }: { flaws: Flaw[]; current?: Condition[] }) {
  return (
    <>
      {flaws.map((f, i) => {
        const c = current?.find((c) => c.flawIndex === i)
        const help =
          conditions.find((d) => d.kind === 'Bane' && d.label === lookup(f.bane.id).label)?.ruleText ??
          ''
        return (
          <div className="skill-info" key={i}>
            <div className="skill-label">
              <Tip label={f.name} help={help} />
            </div>
            <span className="tag-line">
              {[{ id: 'flaw.function' }, ...f.tags, f.bane].map((b, j) => (
                <Tip
                  key={j}
                  tag
                  label={'[' + tagText(boundLabel(b)) + ']'}
                  help={
                    thresholdText(lookup(b.id).ruleText, b.n) +
                    ' ' +
                    quote(b) +
                    ' Flaw Points. ' +
                    (b === f.bane ? help : '')
                  }
                />
              ))}
            </span>
            <p>
              Static Magnitude {f.magnitude} · {f.points} Flaw Points
              {c ? ' · ' + (c.inactive ? 'Inactive' : 'Magnitude ' + c.magnitude) : ''}
            </p>
          </div>
        )
      })}
      <p>{flaws.reduce((s, f) => s + f.points, 0)} Flaw Points · Funds a 100 BP Skill</p>
    </>
  )
}
