// `/admin/izvestaji` (SPEC §3.9, API.md §5): ask for the report, wait for the Engine's separate process,
// download the PDF. The Engine keeps the state for an hour and has no list of reports, so the page
// knows only the report asked for in this session.
import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CircleAlert, Download, FileCheck, FileText, LoaderCircle } from 'lucide-react'
import { isApiError, isNotImplemented } from '../../api/errors'
import { NotAvailable } from '../../components/feedback/NotAvailable'
import { FormAlert } from '../../components/feedback/SuccessStatus'
import { Button } from '../../components/ui/Button'
import { AdminHeading } from '../../features/admin/AdminPage'
import { NotPdfError, useCreateReport, useDownloadReport } from '../../features/admin/mutations'
import { currentReportQuery, isSlow, reportStatusQuery } from '../../features/admin/queries'
import type { CurrentReport } from '../../features/admin/queries'
import { errorMessage } from '../../i18n/errors'
import { formatMomentInText } from '../../lib/format'

const contents = [
  ['Pet najboljih autora', 'Autori sa najvišom prosečnom ocenom svojih staza.'],
  ['Najposećeniji planinski masiv', 'Masiv na čijim je stazama zabeleženo najviše prelazaka.'],
  ['Ukupan broj prelazaka', 'Svi prelasci koje su korisnici upisali na platformi.'],
]

interface PanelProps {
  icon: ReactNode
  title: string
  children?: ReactNode
  actions?: ReactNode
}

function Panel({ icon, title, children, actions }: PanelProps) {
  return (
    <div>
      <div role="status">
        <h2 className="display flex items-start gap-3 text-h3 text-forest">
          <span className="mt-1.5 shrink-0">{icon}</span>
          {title}
        </h2>
        <div className="mt-3 text-ink-muted">{children}</div>
      </div>
      {actions && <div className="mt-6 flex flex-wrap gap-3">{actions}</div>}
    </div>
  )
}

const asked = (report: CurrentReport) => (
  <p className="tnum">
    Zatražen <time dateTime={report.requestedAt}>{formatMomentInText(report.requestedAt)}</time>
  </p>
)

function ReportState({ report, create }: { report: CurrentReport; create: (label: string, primary?: boolean) => ReactNode }) {
  const query = useQuery(reportStatusQuery(report))
  const download = useDownloadReport()
  const status = query.data?.status

  // The last answer no longer holds once the Engine stops answering.
  if (query.isError) {
    const gone = isApiError(query.error) && query.error.code === 'NOT_FOUND'
    return (
      <Panel
        icon={<CircleAlert aria-hidden className="size-5 text-danger" />}
        title={gone ? 'Izveštaj više nije na serveru' : 'Stanje izveštaja nije učitano'}
        actions={
          gone ? (
            create('Napravi novi izveštaj')
          ) : (
            <>
              <Button variant="primary" onClick={() => void query.refetch()}>
                Proveri ponovo
              </Button>
              {create('Napravi novi izveštaj', false)}
            </>
          )
        }
      >
        {gone ? <p>Server čuva izveštaj ograničeno vreme. Napravite novi.</p> : <p>{errorMessage(query.error)}</p>}
      </Panel>
    )
  }
  if (status === 'failed')
    return (
      <Panel
        icon={<CircleAlert aria-hidden className="size-5 text-danger" />}
        title="Izveštaj nije napravljen"
        actions={create('Pokušaj ponovo')}
      >
        <p>Server nije uspeo da napravi PDF.</p>
        {asked(report)}
      </Panel>
    )
  if (status === 'done') {
    const missing = isApiError(download.error) && download.error.code === 'NOT_FOUND'
    return (
      <Panel
        icon={<FileCheck aria-hidden className="size-5 text-success" />}
        title="Izveštaj je spreman"
        actions={
          <>
            {!missing && (
              <Button
                variant="primary"
                icon={<Download aria-hidden className="size-4" />}
                onClick={() => !download.isPending && download.mutate(report)}
                aria-busy={download.isPending || undefined}
              >
                {download.isPending ? 'Preuzimamo…' : 'Preuzmi PDF'}
              </Button>
            )}
            {create('Napravi novi izveštaj', missing)}
          </>
        }
      >
        {asked(report)}
        <FormAlert className="mt-4">
          {download.error &&
            (download.error instanceof NotPdfError
              ? 'Izveštaj nije preuzet. Server nije poslao ispravan PDF.'
              : missing
                ? 'Izveštaj više nije na serveru. Napravite novi.'
                : `Izveštaj nije preuzet. ${errorMessage(download.error)}`)}
        </FormAlert>
      </Panel>
    )
  }
  // No bar and no percentage: the Engine only says that it is not finished.
  return (
    <Panel icon={<LoaderCircle aria-hidden className="size-5 animate-spin" />} title="Izveštaj se pravi">
      <p>Možete da pređete na drugu stranu administracije i vratite se kasnije.</p>
      {asked(report)}
      {isSlow(report) && <p className="mt-3 font-semibold text-ink">Traje duže nego obično. I dalje proveravamo.</p>}
    </Panel>
  )
}

export default function ReportsPage() {
  const { data: report } = useQuery(currentReportQuery)
  const create = useCreateReport()

  const button = (label: string, primary = true) => (
    <Button
      variant={primary ? 'primary' : 'secondary'}
      onClick={() => !create.isPending && create.mutate()}
      aria-busy={create.isPending || undefined}
    >
      {create.isPending ? 'Šaljemo zahtev…' : label}
    </Button>
  )

  return (
    <>
      <AdminHeading title="Izveštaji" />
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-10 xl:grid-cols-[minmax(0,1fr)_420px] xl:gap-14">
        <section aria-label="PDF izveštaj" className="self-start rounded-ui bg-stone p-6 md:p-8 xl:order-2">
          {isNotImplemented(create.error) ? (
            <NotAvailable feature="PDF izveštaj" />
          ) : (
            <>
              {report ? (
                <ReportState key={report.id} report={report} create={button} />
              ) : (
                <Panel icon={<FileText aria-hidden className="size-5" />} title="Novi izveštaj" actions={button('Napravi izveštaj')}>
                  <p>Server pravi PDF sa trenutnim podacima. Kada bude spreman, ovde ćete moći da ga preuzmete.</p>
                </Panel>
              )}
              <FormAlert className="mt-5">{create.error && `Zahtev nije poslat. ${errorMessage(create.error)}`}</FormAlert>
            </>
          )}
        </section>
        <section aria-labelledby="sadrzaj-naslov">
          <h2 id="sadrzaj-naslov" className="display text-[22px] text-forest">
            Šta izveštaj sadrži
          </h2>
          <dl className="mt-3 border-t border-line">
            {contents.map(([term, text]) => (
              <div key={term} className="grid gap-1 border-b border-line py-4 md:grid-cols-[240px_minmax(0,1fr)] md:gap-8 xl:grid-cols-1 xl:gap-1">
                <dt className="font-bold text-forest">{term}</dt>
                <dd className="text-ink-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  )
}
