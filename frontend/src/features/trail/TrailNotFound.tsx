import { paths } from '../../app/paths'
import { PageMessage } from '../../components/feedback/PageMessage'
import { ButtonLinkTo } from '../../components/ui/Button'

export function TrailNotFound() {
  return (
    <>
      <title>Staza ne postoji – Traily</title>
      <PageMessage
        kicker="404"
        title="Ova staza ne postoji"
        action={
          <ButtonLinkTo to={paths.trails} variant="primary">
            Otvori registar staza
          </ButtonLinkTo>
        }
      >
        Adresa je pogrešna ili je autor uklonio stazu. Potražite drugu u registru.
      </PageMessage>
    </>
  )
}
