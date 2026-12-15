// `/profil` (RequireAuth): who is signed in on the left, the editable data on the right. Nothing
// here except the name and the photograph is shown to other users (the country only for authors).
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { paths } from '../app/paths'
import { can } from '../auth/permissions'
import { useAuth } from '../auth/useAuth'
import { Avatar } from '../components/ui/Avatar'
import { HighestPeak } from '../features/authors/HighestPeak'
import { authorQuery } from '../features/authors/queries'
import { JournalTotals } from '../features/transits/JournalTotals'
import { journalQuery } from '../features/transits/queries'
import { ProfileForm } from '../features/profile/ProfileForm'
import { roleLabel } from '../i18n/labels'
import { formatDate } from '../lib/format'

const link = 'inline-flex min-h-11 items-center font-semibold text-forest underline underline-offset-4 hover:decoration-2'

export default function ProfilePage() {
  const { user } = useAuth()
  const isAuthor = can.createTrail(user)
  // The Engine has a public profile, and with it the highest summit, only for authors and admins.
  const { data: profile } = useQuery({ ...authorQuery(user?.id ?? 0), enabled: !!user && isAuthor })
  const { data: transits = [] } = useQuery({ ...journalQuery, enabled: !!user })
  if (!user) return null

  return (
    <div className="wrap pt-8 pb-16 md:pt-14 md:pb-24">
      <title>Moj profil – Traily</title>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
        <header className="self-start lg:sticky lg:top-28">
          <Avatar user={user} size={112} />
          <h1 className="display mt-6 text-h2-sm leading-[1] wrap-break-word text-forest md:text-[64px]">
            {user.first_name} {user.last_name}
          </h1>
          <p className="mt-4 text-lead text-ink-muted">
            {roleLabel[user.role]}, na Traily-ju od {formatDate(user.created_at)}
          </p>
          {profile && (
            <div className="mt-8 border-t-2 border-forest pt-5">
              <HighestPeak peak={profile.highest_peak} />
            </div>
          )}
          {transits.length > 0 && (
            <JournalTotals transits={transits} className="mt-8 max-w-[26ch] border-t border-line pt-5 text-[26px]" />
          )}
          <ul className="mt-6 flex flex-col">
            <li>
              <Link to={paths.journal} className={link}>
                Moji prelasci
              </Link>
            </li>
            {isAuthor && (
              <li>
                <Link to={paths.author(user.id)} className={link}>
                  Javni profil, kako ga vide drugi
                </Link>
              </li>
            )}
            {can.requestAuthorRole(user) && (
              <li>
                <Link to={paths.becomeAuthor} className={link}>
                  Postani autor i objavljuj staze
                </Link>
              </li>
            )}
          </ul>
        </header>

        <section aria-labelledby="podaci-naslov" className="max-w-[600px]">
          <h2 id="podaci-naslov" className="display text-h3 text-forest">
            Vaši podaci
          </h2>
          <p className="mt-2 mb-8 text-ink-muted">
            Drugima su vidljivi vaše ime i fotografija{isAuthor && ', a na javnom profilu i država'}. Email, adresu i datum
            rođenja ne prikazujemo drugim korisnicima.
          </p>
          <ProfileForm user={user} />
        </section>
      </div>
    </div>
  )
}
