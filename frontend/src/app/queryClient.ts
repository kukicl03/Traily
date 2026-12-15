// TanStack Query defaults (IMPLEMENTATION_PLAN.md §5, §9).
// - staleTime 30 s by default; features override per query (see `api/queryKeys.ts`).
// - Retry once for network errors and 5xx (never 4xx, never 501 stubs); mutations never retry.
// - Session expiry is detected in `apiFetch` (it knows which token a request carried), not here.
//   Toasts are NOT used for request errors (DESIGN.md §11: toasts only for real-time events);
//   each view renders its own ErrorState.
import { QueryClient } from '@tanstack/react-query'
import { isTransient } from '../api/errors'

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // By default TanStack Query pauses everything while the browser says it is offline: a saved
        // trail would look saved, and a page would stay a skeleton. The Engine may also be on this
        // machine or the local network. So requests are always sent, and a failure is shown as one.
        networkMode: 'always',
        // `always` would turn this off.
        refetchOnReconnect: true,
        retry: (failureCount, error) => failureCount < 1 && isTransient(error),
      },
      mutations: { retry: false, networkMode: 'always' },
    },
  })
}
