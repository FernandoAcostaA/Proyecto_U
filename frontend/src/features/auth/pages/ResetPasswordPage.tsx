import { ArrowLeft, CheckCircle2, LockKeyhole } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Button } from '@/shared/components/Button'
import { Field, Input } from '@/shared/components/Field'
import { AuthShell } from '@/features/auth/components/AuthShell'
import { authApi } from '@/features/auth/api'

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const email = searchParams.get('email') ?? ''
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (password !== passwordConfirmation) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setLoading(true)

    try {
      await authApi.resetPassword({
        email,
        token,
        password,
        password_confirmation: passwordConfirmation,
      })
      setDone(true)
    } catch (caught) {
      setError(getApiError(caught))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <div>
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-muted uppercase transition hover:text-gold"
        >
          <ArrowLeft className="size-3.5" />
          Volver al login
        </Link>

        {done ? (
          <>
            <div className="mt-6 grid size-16 place-items-center rounded-2xl border border-success/30 bg-success/10 text-success">
              <CheckCircle2 className="size-8" />
            </div>
            <h1 className="mt-4 font-display text-5xl leading-none tracking-wide text-cream">
              Contraseña actualizada
            </h1>
            <p className="mt-3 text-sm text-muted">
              Ya puedes iniciar sesión con tu nueva contraseña.
            </p>
            <Link to="/login">
              <Button className="mt-6 w-full" icon={<LockKeyhole className="size-4" />}>
                Iniciar sesión
              </Button>
            </Link>
          </>
        ) : (
          <>
            <h1 className="mt-4 font-display text-5xl leading-none tracking-wide text-cream">
              Nueva contraseña
            </h1>
            <p className="mt-3 text-sm text-muted">
              Define una contraseña nueva para <span className="font-semibold text-cream">{email}</span>.
            </p>

            {(!token || !email) && (
              <Alert tone="error" className="mt-5">
                El enlace no es válido. Solicita uno nuevo desde “¿Olvidaste tu contraseña?”.
              </Alert>
            )}

            <form onSubmit={onSubmit} className="mt-7 space-y-4">
              <Field label="Contraseña" hint="Mínimo 8 caracteres." required>
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={8}
                  required
                />
              </Field>
              <Field label="Confirmar contraseña" required>
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={passwordConfirmation}
                  onChange={(event) => setPasswordConfirmation(event.target.value)}
                  minLength={8}
                  required
                />
              </Field>

              {error && <Alert tone="error">{error}</Alert>}

              <Button
                type="submit"
                loading={loading}
                className="w-full"
                icon={<LockKeyhole className="size-4" />}
                disabled={!token || !email}
              >
                Guardar contraseña
              </Button>
            </form>
          </>
        )}
      </div>
    </AuthShell>
  )
}
