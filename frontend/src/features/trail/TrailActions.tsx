// Recording a crossing, then two separate lists (SPEC §3.5): favourites only save the trail, following brings notifications.
// Guests get the same buttons as links to the login page, which returns them here.
import { Bell, BellRing, Footprints, Heart } from 'lucide-react'
import { useLocation } from 'react-router'
import { useAuth } from '../../auth/useAuth'
import { loginUrl } from '../../auth/redirect'
import { errorMessage } from '../../i18n/errors'
import { Button, ButtonLinkTo } from '../../components/ui/Button'
import type { TrailDetail } from '../../types/api'
import { useTrailToggle } from '../trails/mutations'
import type { TrailToggle } from '../trails/mutations'

const copy = {
  favorite: { off: 'Dodaj u omiljene', on: 'U omiljenim', failed: 'Omiljene nisu izmenjene.' },
  follow: { off: 'Prati stazu', on: 'Pratite stazu', failed: 'Praćenje nije izmenjeno.' },
}

function ToggleIcon({ kind, on }: { kind: TrailToggle; on: boolean }) {
  if (kind === 'favorite') return <Heart aria-hidden className={`size-4 ${on ? 'fill-current' : ''}`} />
  return on ? <BellRing aria-hidden className="size-4" /> : <Bell aria-hidden className="size-4" />
}

interface ToggleProps {
  trail: TrailDetail
  kind: TrailToggle
  on: boolean
  toggle: ReturnType<typeof useTrailToggle>
}

function Toggle({ trail, kind, on, toggle }: ToggleProps) {
  return (
    <Button
      variant={on ? 'inverse' : 'ghost-paper'}
      icon={<ToggleIcon kind={kind} on={on} />}
      aria-pressed={on}
      aria-describedby="akcije-opis"
      // Not `disabled`: that would drop keyboard focus while the request runs.
      onClick={() => !toggle.isPending && toggle.mutate({ trail, on: !on })}
    >
      {copy[kind][on ? 'on' : 'off']}
    </Button>
  )
}

export function TrailActions({ trail, onRecord }: { trail: TrailDetail; onRecord: () => void }) {
  const { status } = useAuth()
  const { pathname } = useLocation()
  const favorite = useTrailToggle('favorite')
  const follow = useTrailToggle('follow')
  const error = favorite.error ?? follow.error

  // The session is still being checked: keep the space, show neither version.
  if (status === 'restoring') return <div aria-hidden className="h-[76px]" />

  const member = status === 'authenticated'
  return (
    <div>
      {/* Phones: the main action gets its own row, the other two share the next one. */}
      <div className="flex flex-wrap gap-2 max-md:*:grow max-md:*:px-4 max-md:[&>:first-child]:basis-full">
        {member ? (
          <>
            <Button variant="lime" icon={<Footprints aria-hidden className="size-4" />} onClick={onRecord}>
              Zabeleži prelazak
            </Button>
            <Toggle trail={trail} kind="favorite" on={trail.is_favorite} toggle={favorite} />
            <Toggle trail={trail} kind="follow" on={trail.is_following} toggle={follow} />
          </>
        ) : (
          <>
            <ButtonLinkTo
              to={loginUrl(pathname)}
              variant="lime"
              icon={<Footprints aria-hidden className="size-4" />}
              aria-describedby="akcije-opis"
            >
              Zabeleži prelazak
            </ButtonLinkTo>
            {(['favorite', 'follow'] as const).map((kind) => (
              <ButtonLinkTo
                key={kind}
                to={loginUrl(pathname)}
                variant="ghost-paper"
                icon={<ToggleIcon kind={kind} on={false} />}
                aria-describedby="akcije-opis"
              >
                {copy[kind].off}
              </ButtonLinkTo>
            ))}
          </>
        )}
      </div>
      <p id="akcije-opis" className="mt-3 text-caption text-paper/75">
        Praćenje donosi obaveštenja o novim prelascima i nevremenu.
        {!member && ' Za sve tri radnje potrebna je prijava.'}
      </p>
      <div role="alert">
        {error && (
          <p className="mt-3 w-fit rounded-ui bg-paper px-4 py-3 text-small font-semibold text-danger">
            {favorite.error ? copy.favorite.failed : copy.follow.failed} {errorMessage(error)}
          </p>
        )}
      </div>
    </div>
  )
}
