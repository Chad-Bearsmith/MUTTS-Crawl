import { useLayoutEffect, useRef, type ReactNode } from 'react'
const paths = {
  close: 'M5 5L19 19M5 19L19 5',
  expand: 'M4 10V4H10 M14 4H20V10 M20 14V20H14 M10 20H4V14',
  left: 'M15 5L8 12L15 19',
  right: 'M9 5L16 12L9 19',
  down: 'M5 9L12 16L19 9',
}
export function Glyph({ id }: { id: keyof typeof paths }) {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[id]} />
    </svg>
  )
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <header>
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <Glyph id="close" />
        </button>
      </header>
      {children}
    </dialog>
  )
}
