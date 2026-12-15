// Registration (SPEC §3.2, API.md §3). Fields and limits match the Engine; every new account is
// a hiker (the role is set by the server, there is no role choice here). After 201 the user is
// logged in with the same credentials; if that fails they land on the login page.
import { useState } from 'react'
import type { ReactNode } from 'react'
import { FormProvider, useForm, useFormContext } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { isApiError } from '../../api/errors'
import { paths } from '../../app/paths'
import { authApi } from '../../auth/api'
import { useAuth } from '../../auth/useAuth'
import { FormAlert, SuccessStatus } from '../../components/feedback/SuccessStatus'
import { Button } from '../../components/ui/Button'
import { PasswordField } from '../../components/ui/Field'
import { errorMessage, fieldErrors } from '../../i18n/errors'
import { EmailField, FieldGroup, PersonalFields } from './PersonalFields'
import { PASSWORD_HINT, registerSchema, registerServerMessages } from './schemas'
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

/** Its own component, so that its fields register after the ones above it: focus on the first error follows that order. */
function Credentials() {
  const {
    register,
    formState: { errors },
  } = useFormContext<RegisterInputValues>()
  return (
    <FieldGroup legend="Podaci za prijavu">
      <EmailField />
      <PasswordField label="Lozinka" autoComplete="new-password" help={PASSWORD_HINT} error={errors.password?.message} {...register('password')} />
      <PasswordField
        label="Ponovite lozinku"
        autoComplete="new-password"
        error={errors.password_confirm?.message}
        {...register('password_confirm')}
      />
    </FieldGroup>
  )
}

export function RegisterForm() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')
  const [formError, setFormError] = useState<ReactNode>(null)
  const [created, setCreated] = useState(false)

  const form = useForm<RegisterInputValues, unknown, RegisterValues>({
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

  const {
    handleSubmit,
    setError,
    setFocus,
    formState: { isSubmitting },
  } = form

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
    <FormProvider {...form}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-8" aria-label="Registracija">
        <FormAlert>{formError}</FormAlert>

        <PersonalFields />

        <Credentials />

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
    </FormProvider>
  )
}
