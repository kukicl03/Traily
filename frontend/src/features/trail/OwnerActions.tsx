// "Izmeni" and "Obriši" for the trail's author (`can_edit` from the API; the Engine checks again).
import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { paths } from '../../app/paths'
import type { TrailDetail } from '../../types/api'
import { DeleteTrailDialog } from '../trails/DeleteTrailDialog'

const action =
  'inline-flex min-h-11 items-center gap-2 font-semibold text-paper underline decoration-paper/40 underline-offset-4 transition-colors hover:decoration-paper'

export function OwnerActions({ trail }: { trail: TrailDetail }) {
  const navigate = useNavigate()
  const [asking, setAsking] = useState(false)
  return (
    <div className="flex items-center gap-5 text-small">
      <Link to={paths.trailEdit(trail.id)} className={action}>
        <Pencil aria-hidden className="size-4" />
        Izmeni stazu
      </Link>
      <button type="button" className={action} onClick={() => setAsking(true)}>
        <Trash2 aria-hidden className="size-4" />
        Obriši stazu
      </button>
      <DeleteTrailDialog
        trail={trail}
        open={asking}
        onClose={() => setAsking(false)}
        onDeleted={() =>
          navigate(paths.myTrails, { replace: true, state: { notice: `Staza „${trail.name}“ je obrisana.` } })
        }
      />
    </div>
  )
}
