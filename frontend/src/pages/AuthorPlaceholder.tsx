import { paths } from '../app/paths'
import { ComingSoonPage } from './ComingSoonPage'

/** `/autori/:id` until the author profile is built (phase 6). The trail page already links here. */
export default function AuthorPlaceholder() {
  return <ComingSoonPage title="Profil autora" back={{ to: paths.trails, label: 'Nazad na registar staza' }} />
}
