// Login (SPEC §3.1, API.md §3). Lockout is the server's: 401 INVALID_CREDENTIALS carries
// `remaining_attempts`, 423 ACCOUNT_LOCKED carries `retry_after_seconds`. The client keeps no
// attempt counter of its own; it only shows what the Engine reports and counts the lock down.
// On success the GuestOnly route sends the user to the safe `next` target.
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useSearchParams } from 'react-router'
import { Clock, LockKeyhole } from 'lucide-react'
import { isApiError } from '../../api/errors'
import { paths } from '../../app/paths'
import { useAuth } from '../../auth/useAuth'
import { FormAlert, SuccessStatus } from '../../components/feedback/SuccessStatus'
import { Button } from '../../components/ui/Button'
import { PasswordField, TextField } from '../../components/ui/Field'
import { errorMessage, fieldErrors } from '../../i18n/errors'
import { plural } from '../../lib/format'
import { useNow } from '../../lib/useNow'
import { loginSchema, loginServerMessages } from './schemas'
import type { LoginValues } from './schemas'
import { NoticeBand } from './NoticeBand'

interface Lock {
  email: string
  until: number
  /** Seconds the server reported; the countdown never shows more than this. */
  seconds: number
}

function formatCountdown(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

/** A server-reported lock (falls back to one minute if `retry_after_seconds` is missing). */
function lockFrom(email: string, retryAfterSeconds: unknown): Lock {
  const reported = Number(retryAfterSeconds)
  const seconds = Number.isFinite(reported) && reported > 0 ? Math.ceil(reported) : 60
  return { email, seconds, until: Date.now() + seconds * 1000 }
}

const normalizeEmail = (v: string | undefined) => (v ?? '').trim().toLowerCase()

export function LoginForm() {
  const { login } = useAuth()
  const [params] = useSearchParams()
  const next = params.get('next')
  const expired = params.get('sesija') === 'istekla'
  const registered = params.get('registrovan') === '1'

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    resetField,
    control,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } })

  const [failure, setFailure] = useState<{ error: unknown; remaining?: number } | null>(null)
  const [lock, setLock] = useState<Lock | null>(null)
  const now = useNow(lock ? 1000 : null)
  const email = useWatch({ control, name: 'email' })

  // The lock belongs to the address the server locked; another address may try.
  const secondsLeft = lock ? Math.min(lock.seconds, Math.max(0, Math.ceil((lock.until - now) / 1000))) : 0
  const locked = lock !== null && secondsLeft > 0 && normalizeEmail(email) === lock.email

  const onSubmit = handleSubmit(async (values) => {
    setFailure(null)
    try {
      await login(values)
    } catch (error) {
      if (isApiError(error) && error.code === 'ACCOUNT_LOCKED') {
        setLock(lockFrom(normalizeEmail(values.email), error.extra.retry_after_seconds))
        return
      }
      if (isApiError(error) && error.code === 'INVALID_CREDENTIALS') {
        const remaining = error.extra.remaining_attempts
        setFailure({ error, remaining: typeof remaining === 'number' ? remaining : undefined })
        resetField('password')
        setFocus('password')
        return
      }
      const fields = fieldErrors(error, loginServerMessages)
      const names = Object.keys(fields).filter((f): f is keyof LoginValues => f === 'email' || f === 'password')
      if (names.length > 0) {
        names.forEach((f) => setError(f, { message: fields[f] }))
        setFocus(names[0])
        return
      }
      setFailure({ error })
    }
  })

  const remainingHelp =
    failure?.remaining !== undefined
      ? `Još ${failure.remaining} ${plural(failure.remaining, 'pokušaj', 'pokušaja', 'pokušaja')} pre privremene blokade prijave.`
      : undefined
  const registerHref = next ? `${paths.register}?${new URLSearchParams({ next })}` : paths.register

  return (
    <>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5" aria-label="Prijava">
        {expired && !failure && !lock && (
          <NoticeBand icon={Clock} title="Sesija je istekla">
            Prijavite se ponovo da biste nastavili tamo gde ste stali.
          </NoticeBand>
        )}
        {registered && <SuccessStatus>Nalog je napravljen. Prijavite se.</SuccessStatus>}
        {locked && (
          <NoticeBand icon={LockKeyhole} title="Prijava je privremeno blokirana">
            Posle više neuspešnih pokušaja prijava sa ovom adresom je zaključana. Pokušajte ponovo za{' '}
            <span aria-hidden className="tnum font-bold">
              {formatCountdown(secondsLeft)}
            </span>
            <span className="sr-only">
              {Math.ceil(secondsLeft / 60)} {plural(Math.ceil(secondsLeft / 60), 'minut', 'minuta', 'minuta')}
            </span>
            .
          </NoticeBand>
        )}
        <FormAlert>{failure ? errorMessage(failure.error) : null}</FormAlert>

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
        <PasswordField
          label="Lozinka"
          autoComplete="current-password"
          help={remainingHelp}
          error={errors.password?.message}
          {...register('password')}
        />
        <Button
          type="submit"
          variant="primary"
          className="mt-2 w-full"
          disabled={isSubmitting || locked}
          aria-busy={isSubmitting || undefined}
        >
          {isSubmitting ? 'Prijavljivanje…' : 'Prijavi se'}
        </Button>
      </form>
      <p className="mt-10 border-t border-line pt-6 text-body text-ink-muted">
        Nemate nalog?{' '}
        <Link to={registerHref} className="font-semibold text-forest underline underline-offset-4 hover:decoration-2">
          Napravite nalog
        </Link>
      </p>
    </>
  )
}
