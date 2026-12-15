// Route table (React Router v8, data mode).
// AppRoot (session) → RootLayout (chrome) → in-layout error boundary → pages.
// The home page and the 404 are eager; other pages are lazy chunks (bundle splitting: the auth
// forms carry React Hook Form + Zod, which the home page does not need).
// Guards: GuestOnly (login, registration), RequireAuth (own pages), RequireRole (author / admin
// areas).
import type { ComponentType } from 'react'
import { createBrowserRouter } from 'react-router'
import type { RouteObject } from 'react-router'
import { GuestOnly, RequireAuth, RequireRole } from '../auth/guards'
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
              { path: 'autori/:id', lazy: page(() => import('../pages/AuthorPage')) },
              {
                Component: RequireAuth,
                children: [
                  { path: 'profil', lazy: page(() => import('../pages/ProfilePage')) },
                  { path: 'dnevnik', lazy: page(() => import('../pages/JournalPage')) },
                  { path: 'omiljene', lazy: page(() => import('../pages/FavoritesPage')) },
                  { path: 'pracene', lazy: page(() => import('../pages/FollowedPage')) },
                  { path: 'obavestenja', lazy: page(() => import('../pages/NotificationsPage')) },
                  { path: 'postani-autor', lazy: page(() => import('../pages/BecomeAuthorPage')) },
                ],
              },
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
                children: [
                  {
                    path: 'admin',
                    lazy: page(() => import('./layouts/AdminLayout')),
                    children: [
                      { index: true, lazy: page(() => import('../pages/admin/OverviewPage')) },
                      { path: 'korisnici', lazy: page(() => import('../pages/admin/UsersPage')) },
                      { path: 'zahtevi', lazy: page(() => import('../pages/admin/RoleRequestsPage')) },
                      { path: 'izvestaji', lazy: page(() => import('../pages/admin/ReportsPage')) },
                    ],
                  },
                ],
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
