// Route table (React Router v8, data mode). The home page and the tiny 404 are eager so the
// first paint has no extra round trip; feature pages added in later phases use
// `lazy: () => import('../pages/X').then((m) => ({ Component: m.default }))`
// (vercel-react-best-practices: bundle splitting). New routes go under the pathless layout
// route so they share RootLayout and the in-layout error boundary.
import { createBrowserRouter } from 'react-router'
import { RootLayout } from './layouts/RootLayout'
import { AppCrash, RouteError } from './RouteError'
import HomePage from '../pages/HomePage'
import NotFoundPage from '../pages/NotFoundPage'

export const router = createBrowserRouter([
  {
    Component: RootLayout,
    ErrorBoundary: AppCrash,
    children: [
      {
        ErrorBoundary: RouteError,
        children: [
          { index: true, Component: HomePage },
          { path: '*', Component: NotFoundPage },
        ],
      },
    ],
  },
])
