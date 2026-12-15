import { paths } from '../app/paths'
import { PageMessage } from '../components/feedback/PageMessage'
import { ButtonLinkTo } from '../components/ui/Button'

/**
 * Honest placeholder for a page whose feature is not built yet. It exists so
 * links and route guards are real and testable; the page says plainly that it is not ready.
 */
export function ComingSoonPage({
  title,
  back = { to: paths.home, label: 'Nazad na početnu' },
}: {
  title: string
  back?: { to: string; label: string }
}) {
  return (
    <PageMessage
      title={title}
      action={
        <ButtonLinkTo to={back.to} variant="secondary">
          {back.label}
        </ButtonLinkTo>
      }
    >
      Ova stranica je u pripremi i još ne radi. Pojaviće se ovde čim bude spremna.
    </PageMessage>
  )
}
