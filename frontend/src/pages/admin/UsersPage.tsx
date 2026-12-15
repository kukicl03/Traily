// `/admin/korisnici`: GET /admin/users with the Engine's own search, role filter and pages. Nothing is
// filtered here, because one page is never the whole list. Addresses and birth dates, which the route
// also returns, are not shown: nobody needs them to manage accounts.
import { useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { useAuth } from '../../auth/useAuth'
import { EmptyState } from '../../components/feedback/EmptyState'
import { QueryState } from '../../components/feedback/QueryState'
import { LoadingRegion, Skeleton } from '../../components/feedback/Skeleton'
import { SuccessStatus } from '../../components/feedback/SuccessStatus'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { SelectField, TextField } from '../../components/ui/Field'
import { Pagination } from '../../components/ui/Pagination'
import { AdminHeading, Email } from '../../features/admin/AdminPage'
import { DeleteUserDialog } from '../../features/admin/DeleteUserDialog'
import { ADMIN_PER_PAGE, usersQuery } from '../../features/admin/queries'
import { RoleTag } from '../../features/admin/Tags'
import { parsePage } from '../../features/trails/filters'
import { roleLabel } from '../../i18n/labels'
import { formatDate, formatInt, plural } from '../../lib/format'
import { useDebouncedDraft } from '../../lib/useDebouncedDraft'
import type { Role, User } from '../../types/api'

const roles: Role[] = ['hiker', 'author', 'admin']

function Search({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { draft, setDraft, flush } = useDebouncedDraft(value, onChange)
  return (
    <TextField
      label="Pretraga korisnika"
      type="search"
      name="search"
      autoComplete="off"
      enterKeyHint="search"
      spellCheck={false}
      maxLength={150}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={flush}
      onKeyDown={(e) => e.key === 'Enter' && flush()}
    />
  )
}

const head = 'px-3 py-2.5 text-left text-caption font-bold text-ink first:pl-4 last:pr-4'
const cell = 'px-3 py-2.5 align-middle first:pl-4 last:pr-4'

function UsersTable({ users, selfId, busy, onDelete }: { users: User[]; selfId?: number; busy: boolean; onDelete: (user: User) => void }) {
  return (
    <table aria-busy={busy} className={`w-full table-fixed transition-opacity ${busy ? 'opacity-60' : ''}`}>
      <caption className="sr-only">Korisnici platforme</caption>
      <thead className="bg-stone">
        <tr>
          <th scope="col" className={head}>
            Korisnik
          </th>
          <th scope="col" className={`${head} hidden w-36 md:table-cell`}>
            Uloga
          </th>
          <th scope="col" className={`${head} hidden w-32 md:table-cell`}>
            Registracija
          </th>
          <th scope="col" className={`${head} w-16 md:w-28`}>
            <span className="sr-only">Radnje</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line border-b border-line">
        {users.map((user) => (
          <tr key={user.id}>
            <th scope="row" className={`${cell} text-left font-normal`}>
              <span className="flex items-center gap-3">
                <Avatar user={user} />
                <span className="min-w-0">
                  <span className="block font-semibold wrap-anywhere text-ink">
                    {user.first_name} {user.last_name}
                  </span>
                  <span className="block text-caption text-ink-muted">
                    <Email>{user.email}</Email>
                  </span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-ink-muted md:hidden">
                    <RoleTag role={user.role} />
                    <span className="tnum">od {formatDate(user.created_at)}</span>
                  </span>
                </span>
              </span>
            </th>
            <td className={`${cell} hidden md:table-cell`}>
              <RoleTag role={user.role} />
            </td>
            <td className={`${cell} tnum hidden text-small text-ink-muted md:table-cell`}>{formatDate(user.created_at)}</td>
            <td className={`${cell} text-right`}>
              {user.id === selfId ? (
                <span className="text-caption text-ink-muted">Vaš nalog</span>
              ) : (
                <button
                  type="button"
                  onClick={() => onDelete(user)}
                  aria-label={`Obriši nalog: ${user.first_name} ${user.last_name}`}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-pill px-3 text-small font-semibold text-danger transition-colors hover:bg-danger/10"
                >
                  <Trash2 aria-hidden className="size-4" />
                  <span className="hidden md:inline">Obriši</span>
                </button>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default function UsersPage() {
  const { user: self } = useAuth()
  const [params, setParams] = useSearchParams()
  const list = useRef<HTMLDivElement>(null)
  const [deleting, setDeleting] = useState<User | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const search = params.get('q') ?? ''
  const role = roles.find((r) => r === params.get('uloga'))
  const page = parsePage(params)
  const query = useQuery(usersQuery({ search: search || undefined, role, page }))
  const filtered = search !== '' || role !== undefined
  const total = query.data?.total

  const change = (next: { search?: string; role?: Role | ''; page?: number }) => {
    const to = { search, role: role ?? '', page: 1, ...next }
    const out = new URLSearchParams()
    if (to.search) out.set('q', to.search)
    if (to.role) out.set('uloga', to.role)
    if (to.page > 1) out.set('strana', String(to.page))
    setNotice(null)
    setParams(out, { preventScrollReset: true, replace: next.page === undefined })
  }
  const focusList = () => list.current?.focus({ preventScroll: true })

  return (
    <>
      <AdminHeading title="Korisnici">
        <p role="status" className="tnum text-small text-ink-muted">
          {total !== undefined && !query.isPlaceholderData && `${formatInt(total)} ${plural(total, 'korisnik', 'korisnika', 'korisnika')}`}
        </p>
      </AdminHeading>

      <div className="mt-6 grid gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
        <Search value={search} onChange={(value) => change({ search: value })} />
        <SelectField
          label="Uloga"
          name="role"
          value={role ?? ''}
          onChange={(e) => change({ role: e.target.value as Role | '' })}
          options={[{ value: '', label: 'Sve uloge' }, ...roles.map((r) => ({ value: r, label: roleLabel[r] }))]}
        />
      </div>
      <SuccessStatus className="mt-6">{notice}</SuccessStatus>

      <div ref={list} tabIndex={-1} role="group" aria-label="Lista korisnika" className="mt-6 scroll-mt-28 focus:outline-none">
        <QueryState
          query={query}
          feature="Upravljanje korisnicima"
          errorTitle="Korisnici nisu učitani"
          loading={
            <LoadingRegion label="Učitavamo korisnike…" className="flex flex-col gap-3">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </LoadingRegion>
          }
          isEmpty={(data) => data.items.length === 0}
          empty={
            total ? (
              <EmptyState title="Ova strana ne postoji" action={<Button onClick={() => change({ page: 1 })}>Prva strana</Button>}>
                Lista korisnika ima manje strana.
              </EmptyState>
            ) : (
              <EmptyState
                title={filtered ? 'Nema korisnika za ovaj izbor' : 'Nema korisnika'}
                action={filtered && <Button onClick={() => change({ search: '', role: '' })}>Poništi izbor</Button>}
              >
                {filtered && 'Promenite pretragu ili ulogu.'}
              </EmptyState>
            )
          }
        >
          {(data) => (
            <>
              <UsersTable users={data.items} selfId={self?.id} busy={query.isPlaceholderData} onDelete={setDeleting} />
              <div className="mt-6">
                <Pagination
                  page={page}
                  perPage={ADMIN_PER_PAGE}
                  total={data.total}
                  label="Stranice korisnika"
                  onPageChange={(next) => {
                    change({ page: next })
                    focusList()
                    list.current?.scrollIntoView({ block: 'start' })
                  }}
                />
              </div>
            </>
          )}
        </QueryState>
      </div>

      <DeleteUserDialog
        user={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={(user) => {
          // The last row of the last page: show the page before it.
          if (query.data?.items.length === 1 && page > 1) change({ page: page - 1 })
          setDeleting(null)
          setNotice(`Nalog korisnika ${user.first_name} ${user.last_name} je obrisan.`)
          // After the dialog has closed; its row, where the focus would return, is gone.
          window.setTimeout(focusList)
        }}
      />
    </>
  )
}
