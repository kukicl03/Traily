// The user's own rating, 1 to 5 (API.md §6). Five native radios drawn as stars: arrow keys move
// between them, and nothing is sent before "Sačuvaj ocenu". Rating again replaces the old value.
import { useState } from 'react'
import { Star } from 'lucide-react'
import { useLocation } from 'react-router'
import { isApiError } from '../../api/errors'
import { can } from '../../auth/permissions'
import { loginUrl } from '../../auth/redirect'
import { useAuth } from '../../auth/useAuth'
import { FormAlert, SuccessStatus } from '../../components/feedback/SuccessStatus'
import { Button, ButtonLinkTo } from '../../components/ui/Button'
import { errorMessage } from '../../i18n/errors'
import type { TrailDetail } from '../../types/api'
import { useRateTrail } from '../trails/mutations'

const VALUES = [1, 2, 3, 4, 5]

function RatingForm({ trail }: { trail: TrailDetail }) {
  const rate = useRateTrail(trail.id)
  const [choice, setChoice] = useState<number | null>(null)
  const [pointed, setPointed] = useState<number | null>(null)
  const [missing, setMissing] = useState(false)
  const [done, setDone] = useState<string | null>(null)
  const chosen = choice ?? trail.my_rating
  const filled = pointed ?? chosen ?? 0

  const send = (value: number | null, message: string) => {
    if (rate.isPending) return
    setDone(null)
    rate.mutate(value, {
      onSuccess: () => {
        setChoice(null)
        setDone(message)
      },
    })
  }
  const forbidden = isApiError(rate.error) && rate.error.code === 'FORBIDDEN'

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        setMissing(chosen === null)
        if (chosen !== null) send(chosen, 'Ocena je sačuvana.')
      }}
    >
      <fieldset aria-describedby={missing ? 'ocena-greska' : undefined}>
        <legend className="text-caption font-bold text-ink">{trail.my_rating === null ? 'Ocenite stazu' : 'Vaša ocena'}</legend>
        <div className="mt-1 flex items-center">
          <div className="-ml-2 flex" onPointerLeave={() => setPointed(null)}>
            {VALUES.map((value) => (
              <label
                key={value}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setPointed(value)}
                className="relative grid size-11 cursor-pointer place-items-center rounded-ui has-focus-visible:outline-2 has-focus-visible:outline-forest"
              >
                <input
                  type="radio"
                  name="ocena"
                  value={value}
                  checked={chosen === value}
                  onChange={() => {
                    setChoice(value)
                    setMissing(false)
                    setDone(null)
                  }}
                  className="sr-only"
                />
                <span className="sr-only">{value} od 5</span>
                <Star aria-hidden className={`size-7 transition-colors ${value <= filled ? 'fill-forest text-forest' : 'text-moss'}`} />
              </label>
            ))}
          </div>
          {/* The figure says what the stars show, so the choice never depends on colour. */}
          <span aria-hidden className="tnum ml-2 text-small font-bold whitespace-nowrap text-forest">
            {filled > 0 && `${filled} od 5`}
          </span>
        </div>
        {missing && (
          <p id="ocena-greska" role="alert" className="mt-1 text-caption text-danger">
            Izaberite ocenu od 1 do 5.
          </p>
        )}
      </fieldset>
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
        {(trail.my_rating === null || (choice !== null && choice !== trail.my_rating)) && (
          <Button type="submit" variant="primary" aria-busy={rate.isPending || undefined}>
            {rate.isPending ? 'Čuvamo…' : 'Sačuvaj ocenu'}
          </Button>
        )}
        {trail.my_rating !== null && (
          <Button variant="tertiary" className={choice === null ? '-ml-2' : ''} onClick={() => send(null, 'Ocena je uklonjena.')}>
            Ukloni ocenu
          </Button>
        )}
      </div>
      <SuccessStatus className="mt-3">{done}</SuccessStatus>
      <FormAlert className="mt-3">
        {rate.error && `Ocena nije izmenjena. ${forbidden ? 'Sopstvenu stazu ne možete da ocenite.' : errorMessage(rate.error)}`}
      </FormAlert>
    </form>
  )
}

export function RatingControl({ trail }: { trail: TrailDetail }) {
  const { status, user } = useAuth()
  const { pathname } = useLocation()
  if (status === 'restoring') return <div aria-hidden className="h-28" />
  if (!user) return <ButtonLinkTo to={loginUrl(`${pathname}#komentari`)}>Prijavite se da ocenite</ButtonLinkTo>
  if (!can.rateTrail(user, trail)) return <p className="text-small text-ink-muted">Sopstvenu stazu ne možete da ocenite.</p>
  return <RatingForm trail={trail} />
}
