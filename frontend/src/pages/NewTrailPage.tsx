import { useAuth } from '../auth/useAuth'
import { TrailForm } from '../features/trail-form/TrailForm'

/** `/staze/nova` (RequireRole author). */
export default function NewTrailPage() {
  const { user } = useAuth()
  if (!user) return null // the route guard is already redirecting
  return (
    <div className="wrap pt-8 md:pt-14">
      <title>Nova staza – Traily</title>
      <h1 className="display text-h2-sm leading-[0.98] text-forest md:text-[64px]">Nova staza</h1>
      <p className="mt-4 mb-10 max-w-[560px] text-lead text-ink-muted md:mb-14">
        Opišite stazu tako da neko ko je nikad nije prešao zna šta ga čeka. Sve možete da izmenite i posle objave.
      </p>
      <TrailForm userId={user.id} />
    </div>
  )
}
