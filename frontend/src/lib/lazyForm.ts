// Forms carry React Hook Form and Zod (39 kB gzip). On pages that visitors only read, a form is a
// separate chunk: fetched ahead for signed-in users, never for guests.
import { lazy, useEffect } from 'react'
import type { ComponentType } from 'react'
import { useAuth } from '../auth/useAuth'

export function lazyForm<P>(load: () => Promise<ComponentType<P>>) {
  const module = () => load().then((form) => ({ default: form }))
  const Form = lazy(module)
  function usePreload() {
    const member = useAuth().status === 'authenticated'
    useEffect(() => {
      // A failure is reported when the form is opened.
      if (member) void module().catch(() => {})
    }, [member])
  }
  return { Form, usePreload }
}
