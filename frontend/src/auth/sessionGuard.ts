import { tokenStorage } from './tokenStorage'

/**
 * Remembers who started a request. A mutation that ends after a logout or an account switch must not
 * write its answer (or its rollback) into the next user's cache: check before every cache write.
 */
export function sessionGuard(): () => boolean {
  const token = tokenStorage.get()
  return () => token !== null && tokenStorage.get() === token
}
