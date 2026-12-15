// The filter controls, shared by the desktop bar and the phone sheet, on the home page and /staze.
import { useId } from 'react'
import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CircleAlert } from 'lucide-react'
import type { Difficulty, TrailType } from '../../types/api'
import { difficultyLabel, trailTypeLabel } from '../../i18n/labels'
import { useDebouncedDraft } from '../../lib/useDebouncedDraft'
import { ChoiceGroup, SelectField, TextField } from '../../components/ui/Field'
import { isInverted, normalizeNumber, rangeFields } from './filters'
import type { NumberRange, TrailFilters } from './filters'
import { mountainRangesQuery } from './queries'

export interface FilterProps {
  filters: TrailFilters
  onChange: (patch: Partial<TrailFilters>) => void
}

export function SearchField({ filters, onChange }: FilterProps) {
  const { draft, setDraft, flush } = useDebouncedDraft(filters.search, (search) => onChange({ search }))
  return (
    <TextField
      label="Naziv staze"
      type="search"
      name="search"
      autoComplete="off"
      enterKeyHint="search"
      maxLength={150}
      value={draft}
      placeholder="Midžor, Trem…"
      onChange={(e) => setDraft(e.target.value)}
      onBlur={flush}
      onKeyDown={(e) => e.key === 'Enter' && flush()}
    />
  )
}

/** Range, difficulty and type: the filters the Engine applies. */
export function ChoiceFields({ filters, onChange }: FilterProps) {
  const groupName = useId()
  const ranges = useQuery(mountainRangesQuery)
  return (
    <>
      <SelectField
        label="Planinski masiv"
        name="mountain_range_id"
        value={filters.mountain_range_id}
        help={ranges.isError ? 'Lista masiva trenutno nije učitana.' : undefined}
        onChange={(e) => onChange({ mountain_range_id: e.target.value })}
        options={[
          { value: '', label: 'Svi masivi' },
          ...(ranges.data ?? []).map((r) => ({ value: String(r.id), label: r.name })),
        ]}
      />
      <ChoiceGroup<'' | Difficulty>
        legend="Težina"
        name={groupName}
        value={filters.difficulty}
        onChange={(difficulty) => onChange({ difficulty })}
        options={[
          { value: '', label: 'Sve' },
          ...(['easy', 'medium', 'hard'] as const).map((d) => ({ value: d, label: difficultyLabel[d] })),
        ]}
      />
      <SelectField
        label="Tip staze"
        name="trail_type"
        value={filters.trail_type}
        onChange={(e) => onChange({ trail_type: e.target.value as TrailFilters['trail_type'] })}
        options={[
          { value: '', label: 'Svi tipovi' },
          ...(Object.keys(trailTypeLabel) as TrailType[]).map((t) => ({ value: t, label: trailTypeLabel[t] })),
        ]}
      />
    </>
  )
}

const withComma = (value: string) => value.replace('.', ',')

function LimitField({
  label,
  name,
  unit,
  value,
  invalid,
  describedBy,
  onCommit,
}: {
  label: string
  name: string
  unit: string
  value: string
  invalid: boolean
  describedBy?: string
  onCommit: (value: string) => void
}) {
  const { draft, setDraft, flush } = useDebouncedDraft(value, onCommit, {
    normalize: normalizeNumber,
    display: withComma,
    delayMs: 500,
  })
  const notANumber = draft.trim() !== '' && normalizeNumber(draft) === ''
  return (
    <TextField
      label={label}
      name={name}
      inputMode="decimal"
      autoComplete="off"
      suffix={unit}
      value={draft}
      error={notANumber ? 'Unesite broj.' : undefined}
      {...(invalid && { 'aria-invalid': true, 'aria-describedby': describedBy })}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={flush}
      onKeyDown={(e) => e.key === 'Enter' && flush()}
    />
  )
}

function RangeGroup({
  legend,
  param,
  unit,
  value,
  onChange,
}: {
  legend: string
  param: string
  unit: string
  value: NumberRange
  onChange: (value: NumberRange) => void
}) {
  const id = useId()
  const inverted = isInverted(value)
  return (
    <fieldset>
      <legend className="mb-1.5 text-small font-bold text-forest">{legend}</legend>
      <div className="grid grid-cols-2 gap-3">
        <LimitField
          label="Od"
          name={`${param}_od`}
          unit={unit}
          value={value.min}
          invalid={inverted}
          describedBy={id}
          onCommit={(min) => onChange({ ...value, min })}
        />
        <LimitField
          label="Do"
          name={`${param}_do`}
          unit={unit}
          value={value.max}
          invalid={inverted}
          describedBy={id}
          onCommit={(max) => onChange({ ...value, max })}
        />
      </div>
      {inverted && (
        <p id={id} role="alert" className="mt-1.5 flex items-start gap-1.5 text-caption text-danger">
          <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          „Od“ ne može biti veće od „Do“.
        </p>
      )}
    </fieldset>
  )
}

/** Length, ascent and duration limits (applied to the complete result set, see filters.ts). */
export function RangeFields({ filters, onChange }: FilterProps): ReactNode {
  return rangeFields.map(({ key, label, unit, param }) => (
    <RangeGroup
      key={key}
      legend={label}
      param={param}
      unit={unit}
      value={filters[key]}
      onChange={(v) => onChange({ [key]: v })}
    />
  ))
}
