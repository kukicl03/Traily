import { useEffect, useEffectEvent, useState } from 'react'

interface Options {
  /** Canonical form that is committed and compared ("4,5" → "4.5"). */
  normalize?: (text: string) => string
  /** How a committed value is shown ("4.5" → "4,5"). */
  display?: (value: string) => string
  delayMs?: number
}

const trim = (text: string) => text.trim()
const same = (value: string) => value

/**
 * Text that commits after a pause in typing. The draft follows `value` when it changes from
 * outside (browser Back, "Poništi filtere") but not when our own commit comes back, so a
 * character typed in the meantime is never lost.
 */
export function useDebouncedDraft(
  value: string,
  commit: (value: string) => void,
  { normalize = trim, display = same, delayMs = 350 }: Options = {},
) {
  const [draft, setDraft] = useState(() => display(value))
  const [seen, setSeen] = useState(value)
  const [sent, setSent] = useState(value)

  if (value !== seen) {
    setSeen(value)
    if (value !== sent) {
      setSent(value)
      setDraft(display(value))
    }
  }

  const flush = () => {
    const next = normalize(draft)
    if (next === value) return
    setSent(next)
    commit(next)
  }
  const onPause = useEffectEvent(flush)

  useEffect(() => {
    const timer = window.setTimeout(() => onPause(), delayMs)
    return () => window.clearTimeout(timer)
  }, [draft, delayMs])

  return { draft, setDraft, flush }
}
