import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'

/**
 * One sentence handed over by the previous page (`navigate(to, { state: { notice } })`), e.g.
 * "Staza je objavljena." It is taken out of the history entry, so a reload does not repeat it.
 */
export function useNotice(): string | null {
  const { state, pathname, search, hash } = useLocation()
  const navigate = useNavigate()
  const passed = typeof state?.notice === 'string' ? (state.notice as string) : null
  const [notice] = useState(passed)
  useEffect(() => {
    if (passed) void navigate({ pathname, search, hash }, { replace: true, state: null, preventScrollReset: true })
  }, [passed, navigate, pathname, search, hash])
  return notice
}
