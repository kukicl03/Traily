// Development only (`npm run dev:simulation`): the administrator routes of docs/API.md §5, which the
// Engine still answers with 501, played from memory in the documented shapes. Opening the pages still
// takes a real administrator's session; nothing here changes a role or reaches the Engine or a build.
import { ApiError } from '../api/errors'
import type { ApiErrorCode } from '../api/errors'
import type { AdminApi } from '../features/admin/api'
import type { Paginated, ReportStatus, Role, RoleRequest, User } from '../types/api'
import { send } from './simulation'

const failures = {
  '403': [403, 'FORBIDDEN'],
  '404': [404, 'NOT_FOUND'],
  '409': [409, 'CONFLICT'],
  '500': [500, 'UNKNOWN_ERROR'],
  '501': [501, 'NOT_IMPLEMENTED'],
  mreža: [0, 'NETWORK_ERROR'],
} satisfies Record<string, [number, ApiErrorCode]>

export type Answer = 'radi' | 'prazno' | keyof typeof failures
export type ReportEnd = 'done' | 'failed' | 'nije PDF' | 'stalno pending'

export const adminAnswers = { read: 'radi' as Answer, write: 'radi' as Answer, report: 'done' as ReportEnd }
export const readAnswers: Answer[] = ['radi', 'prazno', '403', '500', '501', 'mreža']
export const writeAnswers: Answer[] = ['radi', '403', '404', '409', '500', '501', 'mreža']
export const reportEnds: ReportEnd[] = ['done', 'failed', 'nije PDF', 'stalno pending']

async function answer<T>(kind: 'read' | 'write', value: () => T): Promise<T> {
  await new Promise((resolve) => window.setTimeout(resolve, 250))
  const chosen = adminAnswers[kind]
  if (chosen !== 'radi' && chosen !== 'prazno') {
    const [status, code] = failures[chosen]
    throw new ApiError(status, code, 'Simulated failure')
  }
  return value()
}

const first = ['Ana', 'Marko', 'Jelena', 'Nikola', 'Ivana', 'Stefan', 'Mina', 'Luka', 'Sara', 'Vuk', 'Teodora', 'Petar']
const last = ['Simić', 'Petrović', 'Ilić', 'Jovanović', 'Kostić']
const day = (n: number) => new Date(Date.UTC(2026, 10, 30 - n, 9, 15)).toISOString()

let users: User[] = Array.from({ length: 47 }, (_, i) => ({
  id: 5_000 + i,
  first_name: i === 3 ? 'Aleksandra Katarina Anastasija' : first[i % first.length],
  last_name: i === 3 ? 'Stojanović Radosavljević-Hadžimihailović' : last[i % last.length],
  email: i === 3 ? 'aleksandra.katarina.anastasija.stojanovic.radosavljevic@simulacija.example.com' : `korisnik${i + 1}@simulacija.example.com`,
  birth_date: '1990-01-01',
  gender: 'female',
  country: 'Srbija',
  street: 'Simulirana',
  street_number: String(i + 1),
  role: i === 0 ? 'admin' : i % 5 === 1 ? 'author' : 'hiker',
  profile_image_url: null,
  created_at: day(i),
}))

const applicant = ({ id, first_name, last_name, profile_image_url, email }: User) => ({ id, first_name, last_name, profile_image_url, email })
let requests: RoleRequest[] = [
  ...[2, 3, 4].map((i) => ({ id: 800 + i, user: applicant(users[i]), status: 'pending' as const, rejection_reason: null, created_at: day(i - 4), decided_at: null })),
  { id: 790, user: applicant(users[6]), status: 'approved', rejection_reason: null, created_at: day(9), decided_at: day(8) },
  {
    id: 789,
    user: applicant(users[7]),
    status: 'rejected',
    rejection_reason: 'U dnevniku nema nijednog prelaska.\nZabeležite nekoliko staza koje ste prešli, pa pošaljite novi zahtev.',
    created_at: day(12),
    decided_at: day(11),
  },
]

function paged<T>(all: T[], page = 1, per_page = 20): Paginated<T> {
  const items = adminAnswers.read === 'prazno' ? [] : all
  return { items: items.slice((page - 1) * per_page, page * per_page), page, per_page, total: items.length }
}
const count = (role: Role) => users.filter((u) => u.role === role).length

function decide(id: number, status: 'approved' | 'rejected', rejection_reason: string | null): RoleRequest {
  const found = requests.find((r) => r.id === id)
  if (!found) throw new ApiError(404, 'NOT_FOUND', 'Simulated')
  if (found.status !== 'pending') throw new ApiError(409, 'CONFLICT', 'Simulated')
  const decided = { ...found, status, rejection_reason, decided_at: new Date().toISOString() }
  requests = requests.map((r) => (r.id === id ? decided : r))
  if (status === 'approved') users = users.map((u) => (u.id === found.user.id ? { ...u, role: 'author' } : u))
  send('role_request:updated', decided)
  return decided
}

/** A new request, as POST /role-requests would cause it. */
export function simulateRequest() {
  const free = users.find((u) => u.role === 'hiker' && !requests.some((r) => r.user.id === u.id && r.status === 'pending'))
  if (!free) return
  const request: RoleRequest = {
    id: Math.max(...requests.map((r) => r.id)) + 100,
    user: applicant(free),
    status: 'pending',
    rejection_reason: null,
    created_at: new Date().toISOString(),
    decided_at: null,
  }
  requests = [request, ...requests]
  send('role_request:created', request)
}

/** Another administrator approves the newest pending request. */
export function simulateOtherAdmin() {
  const request = requests.find((r) => r.status === 'pending')
  if (request) decide(request.id, 'approved', null)
}

/** One page that says what it is. */
function demoPdf(): Blob {
  const text = 'BT /F1 24 Tf 72 740 Td (DEMONSTRACIJA) Tj 0 -36 Td /F1 14 Tf (Simulirani PDF, nije izvestaj sa servera.) Tj ET'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = objects.map((body, i) => {
    const at = pdf.length
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`
    return at
  })
  const table = offsets.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')
  pdf += `xref\n0 6\n0000000000 65535 f \n${table}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${pdf.length}\n%%EOF\n`
  return new Blob([pdf], { type: 'application/pdf' })
}

const reports = new Map<string, number>()
function reportStatus(id: string | number): ReportStatus {
  const asked = reports.get(String(id))
  if (asked === undefined) throw new ApiError(404, 'NOT_FOUND', 'Simulated')
  if (adminAnswers.report === 'stalno pending' || Date.now() - asked < 4_000) return 'pending'
  return adminAnswers.report === 'failed' ? 'failed' : 'done'
}

export const simulatedAdminApi: AdminApi = {
  stats: () =>
    answer('read', () =>
      adminAnswers.read === 'prazno'
        ? { users_total: 0, hikers: 0, authors: 0, trails_total: 0 }
        : { users_total: users.length, hikers: count('hiker'), authors: count('author'), trails_total: 31 },
    ),
  users: ({ role, search = '', page, per_page }) =>
    answer('read', () => {
      const text = search.toLocaleLowerCase('sr')
      const match = (u: User) => `${u.first_name} ${u.last_name} ${u.email}`.toLocaleLowerCase('sr').includes(text)
      return paged(users.filter((u) => (!role || u.role === role) && match(u)), page, per_page)
    }),
  deleteUser: (id) =>
    answer('write', () => {
      if (!users.some((u) => u.id === id)) throw new ApiError(404, 'NOT_FOUND', 'Simulated')
      users = users.filter((u) => u.id !== id)
      requests = requests.filter((r) => r.user.id !== id)
    }),
  roleRequests: ({ status, page, per_page }) => answer('read', () => paged(requests.filter((r) => r.status === status), page, per_page)),
  approve: (id) => answer('write', () => decide(id, 'approved', null)),
  reject: (id, reason) => answer('write', () => decide(id, 'rejected', reason)),
  createReport: () =>
    answer('write', () => {
      const report_id = `simulacija-${reports.size + 1}`
      reports.set(report_id, Date.now())
      return { report_id }
    }),
  reportStatus: (id) => answer('read', () => ({ status: reportStatus(id) })),
  downloadReport: () =>
    answer('read', () => (adminAnswers.report === 'nije PDF' ? new Blob(['<html>greška</html>'], { type: 'text/html' }) : demoPdf())),
}
