// Personal data and address: the same fields on registration and on the profile. Reads the form
// from FormProvider; the form's values must contain `PersonalValues`.
import type { ReactNode } from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import { ChoiceGroup, TextField } from '../../components/ui/Field'
import { genderLabel } from '../../i18n/labels'
import type { Gender } from '../../types/api'
import { GENDERS, todayIso } from './schemas'

interface PersonalValues {
  first_name: string
  last_name: string
  birth_date: string
  gender: Gender
  country: string
  street: string
  street_number: string
}

const genderOptions = GENDERS.map((g) => ({ value: g, label: genderLabel[g] }))

/** A titled group of fields under a hairline. */
export function FieldGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <div className="border-t border-line pt-6">
      <fieldset className="flex flex-col gap-5">
        <legend className="mb-5 text-small font-bold text-forest">{legend}</legend>
        {children}
      </fieldset>
    </div>
  )
}

export function PersonalFields() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<PersonalValues>()
  return (
    <>
      <FieldGroup legend="Lični podaci">
        <div className="grid gap-5 md:grid-cols-2">
          <TextField label="Ime" autoComplete="given-name" error={errors.first_name?.message} {...register('first_name')} />
          <TextField label="Prezime" autoComplete="family-name" error={errors.last_name?.message} {...register('last_name')} />
        </div>
        <TextField
          label="Datum rođenja"
          type="date"
          autoComplete="bday"
          max={todayIso()}
          error={errors.birth_date?.message}
          {...register('birth_date')}
        />
        <Controller
          control={control}
          name="gender"
          render={({ field, fieldState }) => (
            <ChoiceGroup<string>
              legend="Pol"
              name={field.name}
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              inputRef={field.ref}
              options={genderOptions}
              error={fieldState.error?.message}
            />
          )}
        />
      </FieldGroup>

      <FieldGroup legend="Adresa">
        <TextField label="Država" autoComplete="country-name" error={errors.country?.message} {...register('country')} />
        <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-4">
          <TextField label="Ulica" autoComplete="address-line1" error={errors.street?.message} {...register('street')} />
          <TextField label="Broj" autoComplete="off" error={errors.street_number?.message} {...register('street_number')} />
        </div>
      </FieldGroup>
    </>
  )
}

/** Rendered after `PersonalFields`; `register` order decides which error gets the focus. */
export function EmailField({ help }: { help?: string }) {
  const {
    register,
    formState: { errors },
  } = useFormContext<{ email: string }>()
  return (
    <TextField
      label="Email"
      type="email"
      autoComplete="email"
      inputMode="email"
      autoCapitalize="none"
      spellCheck={false}
      help={help}
      error={errors.email?.message}
      {...register('email')}
    />
  )
}
