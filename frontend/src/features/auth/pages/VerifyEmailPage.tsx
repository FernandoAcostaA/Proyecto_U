import { CheckCircle2, MailCheck, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Button } from '@/shared/components/Button'
import { AuthShell } from '@/features/auth/components/AuthShell'
import { LogoutButton } from '@/features/auth/components/LogoutButton'
import { useAuth } from '@/features/auth/context/AuthContext'

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const { user, status, resendVerification } = useAuth()
  const email = searchParams.get('email') ?? user?.email ?? ''
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  if (status === 'anonymous') {
    return <Navigate to="/login" replace />
  }

  if (user?.rol === 'cliente' && user.email_verified) {
    return <Navigate to="/app/mis-citas" replace />
  }

  const resend = async () => {
    setLoading(true)
    setError('')
    setMessage('')

    try {
      setMessage(await resendVerification())
    } catch (caught) {
      setError(getApiError(caught))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <div>
        <div className="grid size-16 place-items-center rounded-2xl border border-gold/30 bg-gold/10 text-gold">
          <MailCheck className="size-8" />
        </div>
        <h1 className="mt-4 font-display text-5xl leading-none tracking-wide text-cream">
          Verifica tu correo
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Enviamos un enlace de verificación a{' '}
          <span className="font-semibold text-cream">{email || 'tu correo'}</span>. Ábrelo para
          activar el acceso a tus citas.
        </p>

        {message && <Alert tone="success" className="mt-5">{message}</Alert>}
        {error && <Alert tone="error" className="mt-5">{error}</Alert>}

        <div className="mt-6 space-y-3">
          <Button
            onClick={() => void resend()}
            loading={loading}
            className="w-full"
            icon={<RefreshCw className="size-4" />}
            disabled={status !== 'authenticated'}
          >
            Reenviar enlace
          </Button>

          {user?.email_verified && (
            <Link to="/app/mis-citas">
              <Button variant="outline" className="w-full" icon={<CheckCircle2 className="size-4" />}>
                Ir a mis citas
              </Button>
            </Link>
          )}

          <div className="flex justify-center">
            <LogoutButton onLoggedOut={() => window.location.assign('/login')} />
          </div>
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed text-muted">
          Si no encuentras el correo, revisa la carpeta de spam o confirma que el correo sea correcto.
        </p>
      </div>
    </AuthShell>
  )
}
