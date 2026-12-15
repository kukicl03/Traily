import { useId, useState } from 'react'
import type { InputHTMLAttributes, ReactNode, Ref, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { ChevronDown, CircleAlert, Eye, EyeOff } from 'lucide-react'
import { ChoiceChip } from './Chip'

const control =
  'block w-full min-h-12 rounded-ui border bg-white px-3.5 text-body text-ink placeholder:text-ink-muted ' +
  'transition-colors hover:border-ink focus:outline-none focus-visible:border-primary focus-visible:ring-2 ' +
  'focus-visible:ring-forest/25 aria-[invalid=true]:border-danger'

interface FieldShellProps {
  id: string
  label: string
  help?: string
  error?: string
  optional?: boolean
  hideLabel?: boolean
  children: ReactNode
}

function FieldShell({ id, label, help, error, optional, hideLabel, children }: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-caption font-bold text-ink'}>
        {label}
        {optional && <span className="font-normal text-ink-muted"> (opciono)</span>}
      </label>
      {children}
      {help && !error && (
        <p id={`${id}-help`} className="text-caption text-ink-muted">
          {help}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="flex items-start gap-1.5 text-caption text-danger">
          <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  )
}

function describedBy(id: string, help?: string, error?: string) {
  if (error) return `${id}-error`
  if (help) return `${id}-help`
  return undefined
}

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  help?: string
  error?: string
  optional?: boolean
  hideLabel?: boolean
  suffix?: string
}

export function TextField({ label, help, error, optional, hideLabel, suffix, className = '', ...rest }: TextFieldProps) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} help={help} error={error} optional={optional} hideLabel={hideLabel}>
      <div className="relative">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, help, error)}
          className={`${control} border-field ${suffix ? 'pr-12' : ''} ${className}`}
          {...rest}
        />
        {suffix && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-ink-muted">
            {suffix}
          </span>
        )}
      </div>
    </FieldShell>
  )
}

interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string
  help?: string
  error?: string
  hideLabel?: boolean
  options: { value: string; label: string }[]
}

export function SelectField({ label, help, error, hideLabel, options, className = '', ...rest }: SelectFieldProps) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} help={help} error={error} hideLabel={hideLabel}>
      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, help, error)}
          className={`${control} appearance-none border-field pr-10 ${className}`}
          {...rest}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted" />
      </div>
    </FieldShell>
  )
}

interface ChoiceGroupProps<T extends string> {
  legend: string
  name: string
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string; icon?: ReactNode }[]
  error?: string
  /** Attached to the first option, so a form library can focus the group on error. */
  inputRef?: Ref<HTMLInputElement>
  onBlur?: () => void
}

/** Radio group drawn as segmented chips; still native radios for keyboard and screen readers. */
export function ChoiceGroup<T extends string>({ legend, name, value, onChange, options, error, inputRef, onBlur }: ChoiceGroupProps<T>) {
  const id = useId()
  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="mb-1.5 text-caption font-bold text-ink">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o, i) => (
          <ChoiceChip
            key={o.value}
            name={name}
            value={o.value}
            checked={value === o.value}
            onSelect={() => onChange(o.value)}
            inputRef={i === 0 ? inputRef : undefined}
            onBlur={onBlur}
          >
            {o.icon}
            {o.label}
          </ChoiceChip>
        ))}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-caption text-danger">
          <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          {error}
        </p>
      )}
    </fieldset>
  )
}

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'id'> {
  label: string
}

export function Checkbox({ label, ...rest }: CheckboxProps) {
  const id = useId()
  return (
    <div className="flex min-h-11 items-center gap-3">
      <input
        id={id}
        type="checkbox"
        className="size-5 shrink-0 cursor-pointer rounded-tag border-field accent-primary"
        {...rest}
      />
      <label htmlFor={id} className="cursor-pointer text-body text-ink">
        {label}
      </label>
    </div>
  )
}

interface TextAreaFieldProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label: string
  help?: string
  error?: string
  optional?: boolean
  hideLabel?: boolean
}

/** Multi-line text (comment text, equipment, rejection reason). Same shell as TextField. */
export function TextAreaField({ label, help, error, optional, hideLabel, rows = 4, className = '', ...rest }: TextAreaFieldProps) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} help={help} error={error} optional={optional} hideLabel={hideLabel}>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, help, error)}
        className={`${control} border-field py-3 leading-[1.5] ${className}`}
        {...rest}
      />
    </FieldShell>
  )
}

interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> {
  label: string
  help?: string
  error?: string
  hideLabel?: boolean
}

/** Password input with a show/hide toggle (a pressed-state button inside the field). */
export function PasswordField({ label, help, error, hideLabel, className = '', ...rest }: PasswordFieldProps) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  return (
    <FieldShell id={id} label={label} help={help} error={error} hideLabel={hideLabel}>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, help, error)}
          className={`${control} border-field pr-14 ${className}`}
          {...rest}
        />
        <button
          type="button"
          aria-controls={id}
          aria-pressed={visible}
          aria-label={visible ? 'Sakrij lozinku' : 'Prikaži lozinku'}
          onClick={() => setVisible((v) => !v)}
          className="absolute inset-y-0 right-0.5 my-auto grid size-11 place-items-center rounded-pill text-ink-muted transition-colors hover:bg-stone hover:text-ink"
        >
          {visible ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
        </button>
      </div>
    </FieldShell>
  )
}
