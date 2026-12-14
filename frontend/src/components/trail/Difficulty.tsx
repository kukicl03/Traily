import type { Difficulty as DifficultyValue } from '../../types/api'
import { difficultyLabel } from '../../i18n/labels'

/** Shape + text, never colour alone (DESIGN.md): laka circle, srednja square, zahtevna diamond. */
export function DifficultyShape({ value }: { value: DifficultyValue }) {
  return (
    <svg viewBox="0 0 12 12" className="size-2.5 shrink-0" aria-hidden>
      {value === 'easy' && <circle cx="6" cy="6" r="5" fill="currentColor" />}
      {value === 'medium' && <rect x="1.5" y="1.5" width="9" height="9" fill="currentColor" />}
      {value === 'hard' && <path d="M6 0.5 11.5 6 6 11.5 0.5 6Z" fill="currentColor" />}
    </svg>
  )
}

export function DifficultyBadge({ value, onDark = false }: { value: DifficultyValue; onDark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-tag px-2 py-1 text-caption leading-none font-bold ${
        onDark ? 'bg-paper text-forest' : 'bg-stone text-forest'
      }`}
    >
      <DifficultyShape value={value} />
      <span>
        <span className="sr-only">Težina: </span>
        {difficultyLabel[value]}
      </span>
    </span>
  )
}

export function DifficultyLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Oznake težine">
      {(['easy', 'medium', 'hard'] as const).map((v) => (
        <li key={v}>
          <DifficultyBadge value={v} />
        </li>
      ))}
    </ul>
  )
}
