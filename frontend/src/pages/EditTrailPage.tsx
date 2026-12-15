// `/staze/:id/izmena` (RequireRole author, then ownership from the API's `can_edit`).
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { isApiError } from '../api/errors'
import { paths } from '../app/paths'
import { can } from '../auth/permissions'
import { useAuth } from '../auth/useAuth'
import { ErrorState } from '../components/feedback/ErrorState'
import { PageMessage } from '../components/feedback/PageMessage'
import { LoadingRegion, Skeleton } from '../components/feedback/Skeleton'
import { ButtonLinkTo } from '../components/ui/Button'
import { TrailNotFound } from '../features/trail/TrailNotFound'
import { TrailForm } from '../features/trail-form/TrailForm'
import { trailDetailQuery } from '../features/trails/queries'

function EditTrail({ id }: { id: number }) {
  const { user } = useAuth()
  // The form copies its values once, so it waits for the current ones instead of a cached trail.
  const query = useQuery({ ...trailDetailQuery(id), refetchOnMount: 'always' })
  const { data: trail, error, isFetchedAfterMount, refetch } = query

  if (isApiError(error) && error.code === 'NOT_FOUND') return <TrailNotFound />
  if (!isFetchedAfterMount)
    return (
      <LoadingRegion label="Učitavamo stazu…" className="wrap pt-8 pb-20 md:pt-14">
        <Skeleton className="h-14 w-80 max-w-full" />
        <div className="mt-14 grid gap-5 lg:ml-[284px] lg:max-w-[720px]">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-1/2" />
          <Skeleton className="h-40 w-full" />
        </div>
      </LoadingRegion>
    )
  if (!trail)
    return (
      <div className="wrap py-20 md:py-28">
        <ErrorState error={error} title="Staza nije učitana" feature="Izmena staze" onRetry={() => void refetch()} />
      </div>
    )
  if (!user) return null // the route guard is already redirecting
  if (!can.editTrail(trail))
    return (
      <PageMessage
        kicker="403"
        title="Ovu stazu ne možete da menjate"
        action={
          <ButtonLinkTo to={paths.trail(id)} variant="primary">
            Nazad na stazu
          </ButtonLinkTo>
        }
      >
        Stazu menja i briše samo njen autor, {trail.author.first_name} {trail.author.last_name}.
      </PageMessage>
    )

  return (
    <div className="wrap pt-8 md:pt-14">
      <title>{`Izmena: ${trail.name} – Traily`}</title>
      <h1 className="display text-h2-sm leading-[0.98] text-forest md:text-[64px]">Izmena staze</h1>
      <p className="mt-4 mb-10 max-w-[560px] text-lead wrap-break-word text-ink-muted md:mb-14">
        <Link to={paths.trail(id)} className="underline decoration-forest/40 underline-offset-4 hover:decoration-forest">
          {trail.name}
        </Link>
      </p>
      <TrailForm trail={trail} userId={user.id} />
    </div>
  )
}

export default function EditTrailPage() {
  const { id = '' } = useParams()
  if (!/^[1-9]\d{0,8}$/.test(id)) return <TrailNotFound />
  return <EditTrail key={id} id={Number(id)} />
}
