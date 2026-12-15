import { useEffect, useRef, useState } from 'react'

/**
 * A button that opens a panel under it (account menu, notifications). Closes on Esc (focus returns to
 * the button), on a press outside and when the focus leaves. Not modal: the page stays usable.
 */
export function useDisclosure() {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const onBlur = (e: React.FocusEvent) => {
    // Without a new target the window lost the focus, or a focused row was removed: keep it open.
    if (e.relatedTarget && !root.current?.contains(e.relatedTarget as Node)) setOpen(false)
  }
  return { open, setOpen, root, button, onBlur }
}
