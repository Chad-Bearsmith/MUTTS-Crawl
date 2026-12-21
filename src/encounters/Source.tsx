import { Modal } from '../Modal.tsx'
import type { Environment } from '../rules/effects.ts'
import { nameOf, type Condition } from '../rules/conditions.ts'
import { conditions } from '../rules/library.ts'
import { roman } from './generate.ts'

export type SourceIcon = (name: string) => React.ReactNode
export const coverage = (zones: number[]) =>
  (zones.length === 1 ? 'Zone ' : 'Zones ') + zones.map((z) => roman[z]).join(' · ')

// Environmental copies never pulse on entry. Describe the timing of these
// copies rather than the initial application text for personal conditions.
function timing(e: Condition) {
  const m = e.magnitude
  switch (e.label) {
    case 'Recurring X':
      return 'Turn start · ' + m + ' Degrees of ' + e.x + ' Damage.'
    case 'Regenerate':
      return 'Turn start · Recover with ' + m + ' Degrees.'
    case 'Boost X':
      return '+' + m + ' Skill Total on ' + e.x + ' rolls.'
    case 'Hinder X':
      return '−' + m + ' Skill Total on ' + e.x + ' rolls.'
    case 'Blind':
      return '−' + m + ' Skill Total when targeting others.'
    case 'Hidden':
      return '−' + m + ' Final Degrees on Skills received from others.'
    case 'Reduce Recover':
    case 'Amplify Recover':
      return (e.kind === 'Boon' ? '+' : '−') + m + ' Final Degrees on recovery received.'
    case 'Reduce Bane':
    case 'Amplify Bane':
    case 'Reduce Boon':
    case 'Amplify Boon':
      return (
        (e.label.startsWith('Reduce') ? '−' : '+') +
        m +
        ' Final Degrees on ' +
        e.label.split(' ')[1] +
        's received.'
      )
    default:
      return conditions.find((t) => t.label === e.label && t.kind === e.kind)?.ruleText
  }
}
export function SourceDetails({
  name,
  source,
  close,
  select,
  selected,
}: {
  name: string
  source: Environment
  close: () => void
  select?: () => void
  selected: boolean
}) {
  return (
    <Modal title={name} close={close}>
      <div className="source-info">
        <div className="source-range">
          {coverage(source.zones)}
          {source.interactable && <span>[Interactable]</span>}
        </div>
        <p>Affects everyone in {source.zones.length === 1 ? 'this Zone' : 'these Zones'}.</p>
        {source.effects.map((e) => (
          <section key={e.kind + nameOf(e)}>
            <strong className={e.kind}>
              {e.kind} · [{nameOf(e)}] {e.magnitude}
            </strong>
            <p>{timing(e)}</p>
          </section>
        ))}
        {source.interactable && (
          <p>
            Remove · −1 Magnitude per 5 Final Degrees, rounded up.
            {source.zones.length > 1 ? ' All listed Zones share the change.' : ''}
          </p>
        )}
        {select && (
          <div className="menu">
            <button onClick={select}>
              {selected ? 'Deselect' : 'Target'} {name}
            </button>
          </div>
        )}
      </div>
    </Modal>
  )
}
