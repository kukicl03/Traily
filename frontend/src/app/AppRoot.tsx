import { lazy, Suspense } from 'react'
import { Outlet } from 'react-router'
import { AuthProvider } from '../auth/AuthProvider'
import { env } from '../config/env'
import { NotificationSync } from '../features/notifications/NotificationSync'
import { RealtimeProvider } from '../realtime/RealtimeProvider'
import { AppToaster } from './AppToaster'

const SimulationPanel =
  import.meta.env.DEV && env.simulateRealtime ? lazy(() => import('../dev/SimulationPanel')) : null

/** Root route: the session sits inside the router so it can redirect; the live connection below it. */
export function AppRoot() {
  return (
    <AuthProvider>
      <RealtimeProvider>
        <Outlet />
        <NotificationSync />
        <AppToaster />
        {SimulationPanel && (
          <Suspense fallback={null}>
            <SimulationPanel />
          </Suspense>
        )}
      </RealtimeProvider>
    </AuthProvider>
  )
}
