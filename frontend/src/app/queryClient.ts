// TanStack Query defaults (IMPLEMENTATION_PLAN.md §5, §9).
// - staleTime 30 s by default; features override per query (see `api/queryKeys.ts`).
// - Retry once for network errors and 5xx (never 4xx, never 501 stubs); mutations never retry.
// - Global error hook: any 401 UNAUTHORIZED ends the session via `emitSessionExpired()`.
//   Toasts are NOT used for request errors (DESIGN.md §11: toasts only for real-time events);
//   each view renders its own ErrorState.
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { isTransient, isUnauthorized } from '../api/errors'
import { emitSessionExpired } from '../api/sessionEvents'

function onError(error: unknown) {
  if (isUnauthorized(error)) emitSessionExpired()
}

export function createQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failureCount, error) => failureCount < 1 && isTransient(error),
      },
      mutations: { retry: false },
    },
  })
}
