// `/dnevnik` (RequireAuth): the user's own crossings, newest first, under the month they belong to.
// The whole journal is loaded (GET /users/me/transits), so the totals in the header are complete.
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Footprints } from 'lucide-react'
import { EmptyState } from '../components/feedback/EmptyState'
import { QueryState } from '../components/feedback/QueryState'
import { LoadingRegion, Skeleton } from '../components/feedback/Skeleton'
import { SuccessStatus } from '../components/feedback/SuccessStatus'
import { Button } from '../components/ui/Button'
import { Pagination } from '../components/ui/Pagination'
import { JournalEntry } from '../features/transits/JournalEntry'
import { JournalTotals } from '../features/transits/JournalTotals'
import { journalQuery } from '../features/transits/queries'
import { TransitDialog } from '../features/transits/TransitDialog'
import { useTransitActions } from '../features/transits/useTransitActions'
import { usePagedList } from '../features/trail/usePagedList'
import { formatMonth } from '../lib/format'
import type { Transit } from '../types/api'

const PER_PAGE = 10

function byMonth(transits: Transit[]): [month: string, transits: Transit[]][] {
  const months = new Map<string, Transit[]>()
  for (const t of transits) {
    const month = t.date.slice(0, 7)
    months.set(month, [...(months.get(month) ?? []), t])
  }
  return [...months]
}

export default function JournalPage() {
  const query = useQuery(journalQuery)
  const { page: asked, changePage, top } = usePagedList()
  const [recording, setRecording] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const transits = query.data ?? []
  // Deleting the last crossing of the last page leaves that page empty.
  const page = Math.min(asked, Math.max(1, Math.ceil(transits.length / PER_PAGE)))

  const finish = (text: string, toPage: number) => {
    setNotice(text)
    // After the dialog has closed: behind it the page is inert and takes no focus.
    window.setTimeout(() => changePage(toPage))
  }
  const own = useTransitActions({
    onSaved: () => finish('Izmene prelaska su sačuvane.', page),
    onDeleted: () => finish('Prelazak je obrisan.', page),
  })

  const record = (
    <Button variant="primary" icon={<Footprints aria-hidden className="size-4" />} onClick={() => setRecording(true)}>
      Zabeleži prelazak
    </Button>
  )

  return (
    <div className="wrap pt-8 pb-16 md:pt-14 md:pb-24">
      <title>Moji prelasci – Traily</title>
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div>
          <h1 className="display text-h2-sm leading-[0.98] text-forest md:text-[64px]">Moji prelasci</h1>
          {transits.length > 0 && <JournalTotals transits={transits} className="mt-5 max-w-[26ch] text-[26px] md:text-[34px]" />}
        </div>
        {transits.length > 0 && record}
      </header>

      <div ref={top} tabIndex={-1} role="group" aria-label="Dnevnik prelazaka" className="mt-10 scroll-mt-28 focus:outline-none md:mt-14">
        <SuccessStatus className="mb-8 w-fit">{notice}</SuccessStatus>
        <QueryState
          query={query}
          feature="Dnevnik prelazaka"
          errorTitle="Prelasci nisu učitani"
          loading={
            <LoadingRegion label="Otvaramo dnevnik…" className="flex flex-col gap-8">
              {[0, 1, 2].map((i) => (
                <div key={i} className="grid grid-cols-[64px_minmax(0,1fr)] gap-4 md:grid-cols-[96px_minmax(0,1fr)_220px] md:gap-8">
                  <Skeleton className="h-16" />
                  <Skeleton className="h-36" />
                  <Skeleton className="hidden h-36 md:block" />
                </div>
              ))}
            </LoadingRegion>
          }
          isEmpty={(data) => data.length === 0}
          empty={
            <EmptyState title="Dnevnik je još prazan" action={record}>
              Upišite dan, vreme i distancu kad pređete stazu. Prelazak ostaje ovde i ulazi u listu prelazaka te staze.
            </EmptyState>
          }
        >
          {(data) => (
            <>
              {byMonth(data.slice((page - 1) * PER_PAGE, page * PER_PAGE)).map(([month, entries]) => (
                <section
                  key={month}
                  aria-labelledby={`mesec-${month}`}
                  className="grid grid-cols-[minmax(0,1fr)] border-t-2 border-forest lg:grid-cols-[180px_minmax(0,1fr)] lg:gap-x-10"
                >
                  <h2 id={`mesec-${month}`} className="self-start pt-5 font-bold text-forest lg:sticky lg:top-20 lg:pt-8">
                    {formatMonth(month)}
                  </h2>
                  <ul className="divide-y divide-line">
                    {entries.map((t) => (
                      <li key={t.id}>
                        <JournalEntry transit={t} actions={own.buttons(t)} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
              <Pagination page={page} perPage={PER_PAGE} total={data.length} onPageChange={changePage} label="Strane dnevnika" />
            </>
          )}
        </QueryState>
      </div>

      <TransitDialog open={recording} onClose={() => setRecording(false)} onSaved={() => finish('Prelazak je sačuvan.', 1)} />
      {own.dialogs}
    </div>
  )
}
