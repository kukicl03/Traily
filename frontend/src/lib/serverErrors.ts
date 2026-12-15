import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { isApiError } from '../api/errors'
import { errorMessage, fieldErrors } from '../i18n/errors'

/** Engine field → form field, with the Serbian text shown when the Engine rejects it. In page order. */
export type ServerFields<T extends FieldValues> = Record<string, { field: Path<T>; message: string }>

/** Puts the Engine's field errors on the inputs, focuses the first one, returns the form's message. */
export function applyServerErrors<T extends FieldValues, C, O>(
  form: Pick<UseFormReturn<T, C, O>, 'setError' | 'setFocus'>,
  error: unknown,
  known: ServerFields<T>,
): string {
  const refused = isApiError(error) && error.code === 'VALIDATION_ERROR' ? fieldErrors(error) : {}
  const found = Object.keys(known).filter((name) => name in refused)
  for (const name of found) form.setError(known[name].field, { message: known[name].message })
  if (found.length > 0) form.setFocus(known[found[0]].field)
  return errorMessage(error)
}
