import { useEffect } from 'react'
import { useLocation } from 'react-router'

/** Long enough for the sections above to load; after that the page is the reader's. */
const HOLD_MS = 5000

/**
 * Keeps the section named in the URL hash in place while the data above it loads. The router
 * scrolls there once, but a section that then grows would push the target away. Stops at the
 * first sign that the reader is scrolling.
 */
export function useHashTarget() {
  const { hash, key } = useLocation()

  useEffect(() => {
    const main = document.getElementById('glavni')
    const target = document.getElementById(hash.slice(1))
    if (!hash || !main || !target) return
    const observer = new ResizeObserver(() => target.scrollIntoView({ behavior: 'instant' }))
    observer.observe(main)
    const stop = () => observer.disconnect()
    const timer = window.setTimeout(stop, HOLD_MS)
    const signals = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const
    for (const type of signals) window.addEventListener(type, stop, { passive: true })
    return () => {
      stop()
      window.clearTimeout(timer)
      for (const type of signals) window.removeEventListener(type, stop)
    }
  }, [hash, key])
}
