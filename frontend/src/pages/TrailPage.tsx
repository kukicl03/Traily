// `/staze/:id`. Four independent requests start together (trail, weather, crossings, comments);
// only the trail itself decides whether there is a page, the others fail inside their own section.
import { usePrefetchQuery, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router'
import { isApiError, isNotImplemented } from '../api/errors'
import { paths } from '../app/paths'
import { useAuth } from '../auth/useAuth'
import { errorMessage } from '../i18n/errors'
import { PageMessage } from '../components/feedback/PageMessage'
import { LoadingRegion, Skeleton, SkeletonText } from '../components/feedback/Skeleton'
import { SuccessStatus } from '../components/feedback/SuccessStatus'
import { TrailMedia } from '../components/trail/TrailCard'
import { Button, ButtonLinkTo } from '../components/ui/Button'
import { ContourField } from '../components/ui/ContourField'
import { TrailComments } from '../features/trail/TrailComments'
import { TrailMarks, TrailPreparation, TrailRoute } from '../features/trail/TrailGuide'
import { TrailHeader } from '../features/trail/TrailHeader'
import { TrailNotFound } from '../features/trail/TrailNotFound'
import { TrailTransits } from '../features/trail/TrailTransits'
import { TrailWeather } from '../features/trail/TrailWeather'
import { useNotice } from '../lib/useNotice'
import { trailCommentsQuery, trailDetailQuery, trailTransitsQuery, trailWeatherQuery } from '../features/trails/queries'

/** One grid for the page and its skeleton: the side column runs over the edge of the Forest band. */
const grid = 'wrap grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_420px] lg:grid-rows-[auto_1fr] lg:gap-x-14'
const bandCell = 'relative col-span-full col-start-1 row-start-1 -mx-[50vw] overflow-hidden bg-forest'
const headerCell = 'relative col-start-1 row-start-1 min-w-0 pt-4 pb-28 md:pt-6 lg:pb-12'
const asideCell = 'relative -mt-16 min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:pt-10'
const guideCell = 'min-w-0 pt-14 pb-16 lg:col-start-1 lg:row-start-2 lg:pb-20'

function TrailLoading() {
  return (
    <LoadingRegion label="Učitavamo stazu…" className="overflow-x-clip">
      <div className={grid}>
        <div className={bandCell} />
        <div className={`${headerCell} flex flex-col gap-6`}>
          <Skeleton on="forest" className="mt-3 h-5 w-48" />
          <Skeleton on="forest" className="h-32 w-full" />
          <Skeleton on="forest" className="h-5 w-72 max-w-full" />
          <Skeleton on="forest" className="h-11 w-80 max-w-full" />
          <Skeleton on="forest" className="mt-10 h-16 w-full" />
        </div>
        <div className={`${asideCell} flex flex-col gap-6`}>
          <Skeleton className="aspect-[3/2] w-full" />
          <Skeleton className="h-[440px] w-full" />
        </div>
        <div className={guideCell}>
          <SkeletonText lines={6} />
        </div>
      </div>
    </LoadingRegion>
  )
}

function TrailDetails({ id }: { id: number }) {
  // The answer depends on who asks, and a session change clears the cache: reading the session
  // here renders the page again, so the queries below are asked for the new visitor.
  useAuth()
  const notice = useNotice()
  const [recording, setRecording] = useState(false)
  const trail = useQuery(trailDetailQuery(id))
  const weather = useQuery(trailWeatherQuery(id))
  usePrefetchQuery(trailTransitsQuery(id, 1))
  usePrefetchQuery(trailCommentsQuery(id, 1))

  if (trail.data) {
    const t = trail.data
    return (
      <>
        <title>{`${t.name} – Traily`}</title>
        <article className="overflow-x-clip">
          <div className={grid}>
            <div aria-hidden className={bandCell}>
              <ContourField
                seed={t.id}
                levels={20}
                stroke="var(--color-lime)"
                opacity={0.16}
                className="absolute -top-40 left-1/2 h-[860px] w-[1400px] -translate-x-1/3"
              />
            </div>
            <header className={headerCell}>
              <SuccessStatus className="mb-3 w-fit">{notice}</SuccessStatus>
              <TrailHeader trail={t} onRecord={() => setRecording(true)} />
            </header>
            <div className={asideCell}>
              <TrailMedia trail={t} alt={`${t.name}, ${t.mountain_range.name}`} priority className="aspect-[3/2]" />
              <div className="mt-6">
                <TrailWeather query={weather} highestPointM={t.highest_point_m} />
              </div>
              <div className="mt-10 lg:pb-20">
                <TrailMarks tags={t.tags} />
              </div>
            </div>
            <div className={`${guideCell} flex flex-col gap-14`}>
              <TrailRoute trail={t} />
              <TrailPreparation trail={t} />
            </div>
          </div>
          <TrailTransits trail={t} recording={recording} onRecordingChange={setRecording} />
          <TrailComments trail={t} />
        </article>
      </>
    )
  }

  if (trail.isPending) return <TrailLoading />

  const { error } = trail
  if (isApiError(error) && error.code === 'NOT_FOUND') return <TrailNotFound />
  // Asking again cannot help when the route is not built yet or access is refused.
  const final = isNotImplemented(error) || (isApiError(error) && error.status === 403)
  return (
    <>
      <title>Staza nije učitana – Traily</title>
      <PageMessage
        role="alert"
        title="Staza nije učitana"
        action={
          final ? (
            <ButtonLinkTo to={paths.trails}>Otvori registar staza</ButtonLinkTo>
          ) : (
            <Button variant="primary" onClick={() => void trail.refetch()}>
              Pokušaj ponovo
            </Button>
          )
        }
      >
        {errorMessage(error)}
      </PageMessage>
    </>
  )
}

export default function TrailPage() {
  const { id = '' } = useParams()
  // Anything but a positive whole number can never be a trail, so the Engine is not asked.
  if (!/^[1-9]\d{0,8}$/.test(id)) return <TrailNotFound />
  // The key resets the pages of crossings and comments when one trail links to another.
  return <TrailDetails key={id} id={Number(id)} />
}
