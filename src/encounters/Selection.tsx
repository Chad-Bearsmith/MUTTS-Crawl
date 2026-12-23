import { useId, type ComponentProps } from 'react'
import type { Field } from './choices.ts'
import './controls.css'

// Match Remove's text markers. Only the native input announces the state.
export function ChoiceInput(props: ComponentProps<'input'>) {
  return (
    <>
      <input {...props} />
      {props.type === 'checkbox' && <span aria-hidden="true">{props.checked ? '✓' : '–'}</span>}
    </>
  )
}

// The selected set can be incomplete while editing. Only exact matches
// can be committed, and every enabled addition has a legal completion.
export function Selection({ field, change }: { field: Field; change: (v: string[]) => void }) {
  const uid = useId()
  const { label, values, selected, text } = field
  const ids = [...new Set(values.flat())]
  const radio = values.every((v) => v.length === 1)
  return (
    <fieldset className="selections">
      <legend>{label}</legend>
      {radio && ids.length > 7 ? (
        <select aria-label={label} value={selected[0]} onChange={(e) => change([e.target.value])}>
          {ids.map((id) => (
            <option key={id} value={id}>
              {text(id)}
            </option>
          ))}
        </select>
      ) : (
        <div
          className={
            'selection-grid' +
            (ids.length > 2 && ids.every((v) => text(v).length <= 12) ? ' compact' : '')
          }
        >
          {ids.map((id) => {
            const checked = selected.includes(id)
            const disabled =
              !radio &&
              !checked &&
              !values.some((v) => v.includes(id) && selected.every((n) => v.includes(n)))
            return (
              <label key={id}>
                <ChoiceInput
                  name={uid}
                  type={radio ? 'radio' : 'checkbox'}
                  checked={checked}
                  disabled={disabled}
                  onChange={() =>
                    change(radio ? [id] : checked ? selected.filter((v) => v !== id) : [...selected, id])
                  }
                />
                {text(id)}
              </label>
            )
          })}
        </div>
      )}
    </fieldset>
  )
}
export function Radio({
  label,
  ids,
  selected,
  change,
  text,
}: {
  label: string
  ids: string[]
  selected: string
  change: (id: string) => void
  text: (id: string) => string
}) {
  return ids.length > 1 ? (
    <Selection
      field={{ label, values: ids.map((id) => [id]), selected: [selected], text }}
      change={(v) => change(v[0])}
    />
  ) : null
}
