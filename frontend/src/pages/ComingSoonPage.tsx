import { paths } from '../app/paths'
import { PageMessage } from '../components/feedback/PageMessage'
import { ButtonLinkTo } from '../components/ui/Button'

/**
 * Honest placeholder for a protected page whose feature is not built yet. It exists so the
 * route guard (role check) is real and testable; the page says plainly that it is not ready.
 */
export function ComingSoonPage({ title }: { title: string }) {
  return (
    <PageMessage
      title={title}
      action={
        <ButtonLinkTo to={paths.home} variant="secondary">
          Nazad na početnu
        </ButtonLinkTo>
      }
    >
      Ova stranica je u pripremi i još ne radi. Pojaviće se ovde čim bude spremna.
    </PageMessage>
  )
}
