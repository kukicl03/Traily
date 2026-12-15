// Registration (SPEC §3.2, API.md §3). Fields and limits match the Engine; every new account is
// a hiker (the role is set by the server, there is no role choice here). After 201 the user is
// logged in with the same credentials; if that fails they land on the login page.
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { isApiError } from '../../api/errors'
import { paths } from '../../app/paths'
import { authApi } from '../../auth/api'
import { useAuth } from '../../auth/useAuth'
import { FormAlert, SuccessStatus } from '../../components/feedback/SuccessStatus'
import { Button } from '../../components/ui/Button'
import { ChoiceGroup, PasswordField, TextField } from '../../components/ui/Field'
import { errorMessage, fieldErrors } from '../../i18n/errors'
import { genderLabel } from '../../i18n/labels'
import { GENDERS, PASSWORD_HINT, registerSchema, registerServerMessages, todayIso } from './schemas'
import type { RegisterInputValues, RegisterValues } from './schemas'

/** Form order, for focusing the first server-reported error. */
const FIELD_ORDER = [
  'first_name',
  'last_name',
  'birth_date',
  'gender',
  'country',
  'street',
  'street_number',
  'email',
  'password',
] as const satisfies readonly (keyof RegisterValues)[]

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <div className="border-t border-line pt-6">
      <fieldset className="flex flex-col gap-5">
        <legend className="mb-5 text-small font-bold text-forest">{legend}</legend>
        {children}
      </fieldset>
    </div>
  )
}

const genderOptions = GENDERS.map((g) => ({ value: g, label: genderLabel[g] }))

export function RegisterForm() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')
  const [formError, setFormError] = useState<ReactNode>(null)
  const [created, setCreated] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInputValues, unknown, RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
      birth_date: '',
      country: '',
      street: '',
      street_number: '',
      email: '',
      password: '',
      password_confirm: '',
    },
  })

  const loginHref = next ? `${paths.login}?${new URLSearchParams({ next })}` : paths.login

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    // `password_confirm` is a client-only check; the contract has no such field.
    const { password_confirm: _confirm, ...input } = values
    try {
      await authApi.register(input)
    } catch (error) {
      if (isApiError(error) && error.code === 'CONFLICT') {
        setError('email', { message: 'Nalog sa ovom email adresom već postoji.' })
        setFormError(
          <>
            Nalog sa ovom email adresom već postoji.{' '}
            <Link to={loginHref} className="underline underline-offset-4">
              Prijavite se
            </Link>{' '}
            ili unesite drugu adresu.
          </>,
        )
        setFocus('email')
        return
      }
      const fields = fieldErrors(error, registerServerMessages)
      const invalid = FIELD_ORDER.filter((f) => f in fields)
      if (invalid.length > 0) {
        invalid.forEach((f) => setError(f, { message: fields[f] }))
        setFormError('Neka polja nisu ispravno popunjena. Proverite označena polja.')
        setFocus(invalid[0])
        return
      }
      setFormError(errorMessage(error))
      return
    }

    setCreated(true)
    try {
      await login({ email: input.email, password: input.password }) // GuestOnly redirects on success
    } catch {
      const query = new URLSearchParams({ registrovan: '1', ...(next ? { next } : {}) })
      void navigate(`${paths.login}?${query}`, { replace: true })
    }
  })

  return (
    <>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-8" aria-label="Registracija">
        <FormAlert>{formError}</FormAlert>

        <Group legend="Lični podaci">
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
              <ChoiceGroup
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
        </Group>

        <Group legend="Adresa">
          <TextField label="Država" autoComplete="country-name" error={errors.country?.message} {...register('country')} />
          <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-4">
            <TextField label="Ulica" autoComplete="address-line1" error={errors.street?.message} {...register('street')} />
            <TextField label="Broj" autoComplete="off" error={errors.street_number?.message} {...register('street_number')} />
          </div>
        </Group>

        <Group legend="Podaci za prijavu">
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            error={errors.email?.message}
            {...register('email')}
          />
          <PasswordField label="Lozinka" autoComplete="new-password" help={PASSWORD_HINT} error={errors.password?.message} {...register('password')} />
          <PasswordField
            label="Ponovite lozinku"
            autoComplete="new-password"
            error={errors.password_confirm?.message}
            {...register('password_confirm')}
          />
        </Group>

        <div className="flex flex-col gap-4">
          <Button type="submit" variant="primary" className="w-full" disabled={isSubmitting} aria-busy={isSubmitting || undefined}>
            {isSubmitting ? (created ? 'Prijavljivanje…' : 'Pravimo nalog…') : 'Napravi nalog'}
          </Button>
          <SuccessStatus>{created ? 'Nalog je napravljen. Prijavljujemo vas…' : null}</SuccessStatus>
        </div>
      </form>
      <p className="mt-10 border-t border-line pt-6 text-body text-ink-muted">
        Već imate nalog?{' '}
        <Link to={loginHref} className="font-semibold text-forest underline underline-offset-4 hover:decoration-2">
          Prijavite se
        </Link>
      </p>
    </>
  )
}
