// The route in segments: add, edit, remove, reorder (buttons, so it works by keyboard and touch).
import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, CircleAlert, Plus, Trash2 } from 'lucide-react'
import { useFieldArray } from 'react-hook-form'
import { Button } from '../../components/ui/Button'
import { TextAreaField } from '../../components/ui/Field'
import { useTrailForm } from './progress'

const iconButton =
  'grid size-11 place-items-center rounded-pill text-forest transition-colors hover:bg-stone disabled:cursor-not-allowed disabled:text-ink-muted/50 disabled:hover:bg-transparent'

export function StepsField() {
  const {
    control,
    register,
    formState: { errors },
  } = useTrailForm()
  const { fields, append, remove, move } = useFieldArray({ control, name: 'steps' })
  const list = useRef<HTMLOListElement>(null)
  const [spoken, setSpoken] = useState('')
  // Moving or removing a row would drop the focus; it goes to the control that makes sense next.
  const [focus, setFocus] = useState<{ row: number; on: 'up' | 'down' | 'text' } | null>(null)

  useEffect(() => {
    if (!focus) return
    const row = list.current?.children[focus.row]
    const pick = (what: string) => row?.querySelector<HTMLElement>(`[data-step="${what}"]:not(:disabled)`)
    // At either end of the list the button just used is off; the opposite one is next to it.
    ;(pick(focus.on) ?? pick(focus.on === 'up' ? 'down' : 'up'))?.focus()
  }, [focus])

  const reorder = (from: number, to: number) => {
    move(from, to)
    setFocus({ row: to, on: to < from ? 'up' : 'down' })
    setSpoken(`Deonica je sada na mestu ${to + 1} od ${fields.length}.`)
  }
  const removeAt = (i: number) => {
    remove(i)
    setFocus({ row: Math.min(i, fields.length - 2), on: 'text' })
    setSpoken(`Deonica ${i + 1} je uklonjena.`)
  }

  const listError = errors.steps?.message ?? errors.steps?.root?.message
  return (
    <div>
      <ol
        ref={list}
        className="relative flex flex-col gap-5 before:absolute before:top-4 before:bottom-4 before:left-[15px] before:w-px before:bg-forest/25"
      >
        {fields.map((field, i) => (
          <li key={field.id} className="relative grid grid-cols-[32px_minmax(0,1fr)] gap-x-4 md:grid-cols-[32px_minmax(0,1fr)_auto]">
            <span aria-hidden className="tnum mt-2 grid size-8 place-items-center rounded-full bg-forest text-caption font-bold text-paper">
              {i + 1}
            </span>
            <TextAreaField
              label={`Deonica ${i + 1}`}
              hideLabel
              rows={2}
              className="field-sizing-content min-h-19"
              data-step="text"
              aria-required
              placeholder={i === 0 ? 'Od planinarskog doma širokim putem do prvog sedla…' : undefined}
              error={errors.steps?.[i]?.text?.message}
              {...register(`steps.${i}.text`)}
            />
            <div className="col-start-2 -ml-3 flex md:col-start-3 md:ml-0 md:pt-0.5">
              <button
                type="button"
                data-step="up"
                className={iconButton}
                aria-label={`Pomeri deonicu ${i + 1} naviše`}
                disabled={i === 0}
                onClick={() => reorder(i, i - 1)}
              >
                <ArrowUp aria-hidden className="size-4" />
              </button>
              <button
                type="button"
                data-step="down"
                className={iconButton}
                aria-label={`Pomeri deonicu ${i + 1} naniže`}
                disabled={i === fields.length - 1}
                onClick={() => reorder(i, i + 1)}
              >
                <ArrowDown aria-hidden className="size-4" />
              </button>
              <button
                type="button"
                className={iconButton}
                aria-label={`Ukloni deonicu ${i + 1}`}
                disabled={fields.length === 1}
                onClick={() => removeAt(i)}
              >
                <Trash2 aria-hidden className="size-4" />
              </button>
            </div>
          </li>
        ))}
      </ol>
      <p role="status" className="sr-only">
        {spoken}
      </p>
      {listError && (
        <p className="mt-3 flex items-start gap-1.5 text-caption text-danger">
          <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          {listError}
        </p>
      )}
      <Button className="mt-5 ml-12" icon={<Plus aria-hidden className="size-4" />} onClick={() => append({ text: '' })}>
        Dodaj deonicu
      </Button>
    </div>
  )
}
