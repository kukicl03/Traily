// Keeps unsaved input safe in three ways: a question before leaving inside the app, the
// browser's own question on reload or closing, and, when the 60-minute session runs out in the
// middle of the form, a copy in sessionStorage that the same user gets back after logging in.
import { useCallback, useEffect, useRef } from 'react'
import { useBlocker } from 'react-router'
import { tokenStorage } from '../auth/tokenStorage'

/** Names of the copies: one per user and subject. */
export const draftKey = (userId: number, trailId?: number) => `traily:nacrt-staze:${userId}:${trailId ?? 'nova'}`

export const commentDraft = (userId: number | undefined, trailId: number) => `traily:nacrt-komentara:${userId}:${trailId}`

export function readDraft<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

export function clearDraft(key: string) {
  try {
    sessionStorage.removeItem(key)
  } catch {
    // Storage disabled: there was no draft either.
  }
}

interface Options {
  dirty: boolean
  /** Name of the copy; null for personal data, which is never written to the browser's storage. */
  draft: string | null
  getValues: () => unknown
  /** The user is logging out: leave nothing behind on a shared computer. */
  loggingOut: boolean
}

/** Only the copy: for a form in a dialog, which asks about leaving on its own. */
export function useDraftCopy({ dirty, draft, getValues, loggingOut }: Options) {
  /** Set once leaving is fine: saved, or the user chose to leave. */
  const released = useRef(false)
  const latest = useRef({ dirty, loggingOut, getValues })
  useEffect(() => {
    latest.current = { dirty, loggingOut, getValues }
  })

  // Unmounted without being released: the route guard took the page away (expired session).
  useEffect(
    () => () => {
      const { dirty: unsaved, loggingOut: leaving, getValues: values } = latest.current
      if (!draft || !unsaved || leaving || released.current) return
      try {
        sessionStorage.setItem(draft, JSON.stringify(values()))
      } catch {
        // Storage full or disabled: the draft is lost, as it would be without this copy.
      }
    },
    [draft],
  )

  const release = useCallback(() => {
    released.current = true
    if (draft) clearDraft(draft)
  }, [draft])

  return { released, latest, release }
}

export function useUnsavedGuard(options: Options) {
  const { dirty, draft } = options
  const { released, latest, release } = useDraftCopy(options)

  const blocker = useBlocker(
    useCallback(
      ({ currentLocation, nextLocation }) =>
        dirty &&
        !released.current &&
        !latest.current.loggingOut &&
        // An expired session leaves for the login page without asking; the draft is kept.
        tokenStorage.get() !== null &&
        currentLocation.pathname !== nextLocation.pathname,
      [dirty, released, latest],
    ),
  )

  useEffect(() => {
    if (!dirty) return
    const ask = (e: BeforeUnloadEvent) => {
      if (!released.current) e.preventDefault()
    }
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [dirty, released])

  return {
    asking: blocker.state === 'blocked',
    stay: () => blocker.reset?.(),
    leave: () => {
      release()
      blocker.proceed?.()
    },
    release,
    /** Throws the copy away but keeps guarding what is typed next. */
    discard: () => draft && clearDraft(draft),
  }
}
