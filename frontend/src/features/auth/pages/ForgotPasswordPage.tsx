import { ArrowLeft, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Button } from '@/shared/components/Button'
import { Field, Input } from '@/shared/components/Field'
import { AuthShell } from '@/features/auth/components/AuthShell'
import { authApi } from '@/features/auth/api'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const response = await authApi.forgotPassword({ email: email.trim() })
      setMessage(response.message)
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
        <h1 className="mt-4 font-display text-5xl leading-none tracking-wide text-cream">
          Recupera tu acceso
        </h1>
        <p className="mt-3 text-sm text-muted">
          Escribe el correo de tu cuenta y te enviaremos un enlace para restablecer la contraseña.
        </p>

        <form onSubmit={onSubmit} className="mt-7 space-y-4">
          <Field label="Correo electrónico" required>
            <Input
              type="email"
              autoComplete="email"
              placeholder="tu@correo.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </Field>

          {message && <Alert tone="success">{message}</Alert>}
          {error && <Alert tone="error">{error}</Alert>}

          <Button
            type="submit"
            loading={loading}
            className="w-full"
            icon={<Mail className="size-4" />}
          >
            Enviar enlace
          </Button>
        </form>
      </div>
    </AuthShell>
  )
}
