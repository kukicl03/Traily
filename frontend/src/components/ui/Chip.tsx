import type { ReactNode, Ref } from 'react'

const base =
  'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-pill border font-semibold text-forest transition-colors ' +
  'hover:border-forest has-checked:border-forest has-checked:bg-forest has-checked:text-paper ' +
  'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest'

const density = {
  /** Forms and filter bars. */
  default: 'relative border-forest/30 bg-transparent px-4 text-small',
  /** Over contours (hero): opaque ground, tighter on phones so four chips fit in one row at 390 px. */
  compact: 'border-forest/25 bg-paper px-3 text-[14px] md:px-4 md:text-small',
}

interface ChoiceChipProps {
  name: string
  value: string
  checked: boolean
  onSelect: () => void
  children: ReactNode
  density?: keyof typeof density
  /** For form libraries: lets the group be focused when it has an error. */
  inputRef?: Ref<HTMLInputElement>
  onBlur?: () => void
}

/** One option of a single-choice group: a native radio drawn as a pill (DESIGN.md, Chips). */
export function ChoiceChip({ name, value, checked, onSelect, children, density: d = 'default', inputRef, onBlur }: ChoiceChipProps) {
  return (
    <label className={`${base} ${density[d]}`}>
      <input
        ref={inputRef}
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onSelect}
        onBlur={onBlur}
        className="sr-only"
      />
      {children}
    </label>
  )
}
