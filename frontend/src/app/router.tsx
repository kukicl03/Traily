// Route table (React Router v8, data mode).
// AppRoot (session) → RootLayout (chrome) → in-layout error boundary → pages.
// The home page and the 404 are eager; other pages are lazy chunks (bundle splitting: the auth
// forms carry React Hook Form + Zod, which the home page does not need).
// Guards: GuestOnly (login, registration), RequireRole (author / admin areas). The author
// profile and admin pages are placeholders until phases 6 and 8.
import type { ComponentType } from 'react'
import { createBrowserRouter } from 'react-router'
import type { RouteObject } from 'react-router'
import { GuestOnly, RequireRole } from '../auth/guards'
import HomePage from '../pages/HomePage'
import NotFoundPage from '../pages/NotFoundPage'
import { AppRoot } from './AppRoot'
import { RootLayout } from './layouts/RootLayout'
import { AppCrash, RouteError } from './RouteError'

const page = (load: () => Promise<{ default: ComponentType }>) => () =>
  load().then((m) => ({ Component: m.default }))

/** The route table; exported so tests run it in a memory router. */
export const routes: RouteObject[] = [
  {
    Component: AppRoot,
    ErrorBoundary: AppCrash,
    // First load straight onto a lazy page: nothing until its chunk arrives (a few ms locally).
    HydrateFallback: () => null,
    children: [
      {
        Component: RootLayout,
        children: [
          {
            ErrorBoundary: RouteError,
            children: [
              { index: true, Component: HomePage },
              {
                Component: GuestOnly,
                children: [
                  { path: 'prijava', lazy: page(() => import('../pages/LoginPage')) },
                  { path: 'registracija', lazy: page(() => import('../pages/RegisterPage')) },
                ],
              },
              { path: 'staze', lazy: page(() => import('../pages/TrailsPage')) },
              { path: 'staze/:id', lazy: page(() => import('../pages/TrailPage')) },
              { path: 'autori/:id', lazy: page(() => import('../pages/AuthorPlaceholder')) },
              {
                element: <RequireRole roles={['author']} />,
                children: [
                  { path: 'staze/nova', lazy: page(() => import('../pages/NewTrailPage')) },
                  { path: 'staze/:id/izmena', lazy: page(() => import('../pages/EditTrailPage')) },
                  { path: 'moje-staze', lazy: page(() => import('../pages/MyTrailsPage')) },
                ],
              },
              {
                element: <RequireRole roles={['admin']} />,
                children: [{ path: 'admin', lazy: page(() => import('../pages/AdminPlaceholder')) }],
              },
              { path: '*', Component: NotFoundPage },
            ],
          },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
