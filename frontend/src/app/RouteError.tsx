// Router error boundaries (IMPLEMENTATION_PLAN.md §9). `RouteError` renders inside RootLayout,
// so the header and footer stay usable when one page fails (render error, failed lazy chunk
// after a deploy, thrown 404). `AppCrash` is the last resort if the layout itself fails.
import { isRouteErrorResponse, useRouteError } from 'react-router'
import { isApiError } from '../api/errors'
import { errorMessage } from '../i18n/errors'
import { PageMessage } from '../components/feedback/PageMessage'
import { Button } from '../components/ui/Button'
import NotFoundPage from '../pages/NotFoundPage'

function reload() {
  window.location.reload()
}

function logError(error: unknown) {
  if (import.meta.env.DEV) console.error(error)
}

const reloadButton = (
  <Button variant="primary" onClick={reload}>
    Učitaj ponovo
  </Button>
)

export function RouteError() {
  const error = useRouteError()
  logError(error)

  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />
  if (isApiError(error) && error.code === 'NOT_FOUND') return <NotFoundPage />

  return (
    <PageMessage role="alert" title="Stranica nije učitana" action={reloadButton}>
      {isApiError(error) ? errorMessage(error) : 'Došlo je do greške pri prikazu stranice. Učitajte je ponovo.'}
    </PageMessage>
  )
}

export function AppCrash() {
  const error = useRouteError()
  logError(error)

  return (
    <main className="grid min-h-dvh content-center">
      <PageMessage role="alert" title="Traily trenutno ne radi" action={reloadButton}>
        Aplikacija je naišla na grešku. Učitajte stranicu ponovo.
      </PageMessage>
    </main>
  )
}
