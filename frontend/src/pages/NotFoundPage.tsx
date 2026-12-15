import { paths } from '../app/paths'
import { PageMessage } from '../components/feedback/PageMessage'
import { ButtonLinkTo } from '../components/ui/Button'

export default function NotFoundPage() {
  return (
    <PageMessage
      kicker="404"
      title="Ova stranica ne postoji"
      action={
        <ButtonLinkTo to={paths.home} variant="primary">
          Nazad na početnu
        </ButtonLinkTo>
      }
    >
      Adresa je pogrešna ili je sadržaj uklonjen. Vratite se na početnu i potražite stazu odande.
    </PageMessage>
  )
}
