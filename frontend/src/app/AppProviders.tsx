// Outside the router: QueryClientProvider. Inside it (AppRoot): AuthProvider, which needs the client
// to clear the cache on logout, then RealtimeProvider, which needs the session.
import { lazy, Suspense, useState } from 'react'
import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { env } from '../config/env'
import { createQueryClient } from './queryClient'

const QueryDevtools = env.queryDevtools
  ? lazy(() => import('@tanstack/react-query-devtools').then((m) => ({ default: m.ReactQueryDevtools })))
  : null

export function AppProviders({ children }: { children: ReactNode }) {
  // One client per app instance (not module-level), so tests can mount isolated trees.
  const [queryClient] = useState(createQueryClient)

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {QueryDevtools && (
        <Suspense fallback={null}>
          <QueryDevtools initialIsOpen={false} />
        </Suspense>
      )}
    </QueryClientProvider>
  )
}
