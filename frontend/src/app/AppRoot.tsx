import { Outlet } from 'react-router'
import { AuthProvider } from '../auth/AuthProvider'

/** Root route: the session provider sits inside the router so it can redirect. */
export function AppRoot() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  )
}
