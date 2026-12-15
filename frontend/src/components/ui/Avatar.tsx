import type { UserSummary } from '../../types/api'

/**
 * Initials avatar. A real `profile_image_url` replaces the initials once uploads work
 * (POST /uploads/images is still 501).
 */
export function Avatar({ user, size = 36 }: { user: Pick<UserSummary, 'first_name' | 'last_name' | 'profile_image_url'>; size?: number }) {
  const style = { width: size, height: size }
  if (user.profile_image_url) {
    return <img src={user.profile_image_url} alt="" width={size} height={size} style={style} className="rounded-full object-cover" />
  }
  return (
    <span
      aria-hidden
      style={style}
      className="grid place-items-center rounded-full bg-stone text-caption font-bold text-forest ring-1 ring-forest/15"
    >
      {user.first_name[0]}
      {user.last_name[0]}
    </span>
  )
}
