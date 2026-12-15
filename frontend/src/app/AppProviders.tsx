// Provider stack. Order matters for later phases:
// QueryClientProvider → AuthProvider (phase 2, needs the client to clear the cache on logout)
// → SocketProvider (phase 7, needs the token) → router.
import { lazy, Suspense, useState } from 'react'
import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { env } from '../config/env'
import { createQueryClient } from './queryClient'
import { AppToaster } from './AppToaster'

const QueryDevtools = env.queryDevtools
  ? lazy(() => import('@tanstack/react-query-devtools').then((m) => ({ default: m.ReactQueryDevtools })))
  : null

export function AppProviders({ children }: { children: ReactNode }) {
  // One client per app instance (not module-level), so tests can mount isolated trees.
  const [queryClient] = useState(createQueryClient)

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <AppToaster />
      {QueryDevtools && (
        <Suspense fallback={null}>
          <QueryDevtools initialIsOpen={false} />
        </Suspense>
      )}
    </QueryClientProvider>
  )
}
