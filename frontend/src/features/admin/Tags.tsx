// The role in words. Most accounts are hikers, so only the roles with more rights stand out.
import { PenLine, ShieldCheck } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { roleLabel } from '../../i18n/labels'
import type { Role } from '../../types/api'

const tag = 'inline-flex items-center gap-1.5 rounded-tag px-2 py-0.5 text-caption font-semibold whitespace-nowrap'

const roles: Record<Exclude<Role, 'hiker'>, [LucideIcon, string]> = {
  author: [PenLine, 'bg-success-bg text-success'],
  admin: [ShieldCheck, 'bg-forest text-paper'],
}

export function RoleTag({ role }: { role: Role }) {
  if (role === 'hiker') return <span className="text-caption font-semibold text-ink-muted">{roleLabel.hiker}</span>
  const [Icon, look] = roles[role]
  return (
    <span className={`${tag} ${look}`}>
      <Icon aria-hidden className="size-3.5" />
      {roleLabel[role]}
    </span>
  )
}
