import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Alert } from '@/shared/components/Alert'
import { Button } from '@/shared/components/Button'
import { Field, Input } from '@/shared/components/Field'
import { getApiError } from '@/shared/api/client'
import { roleHome } from '@/shared/lib/roles'
import { AuthShell } from '@/features/auth/components/AuthShell'
import { useAuth } from '@/features/auth/context/AuthContext'

const demoAccounts = [
  { label: 'Admin', email: 'admin@blackhound.test' },
  { label: 'Barbero', email: 'barbero@blackhound.test' },
  { label: 'Cliente', email: 'cliente@blackhound.test' },
]

export function LoginPage() {
  const { user, status, login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (status === 'authenticated' && user) {
    return <Navigate to={roleHome(user.rol)} replace />
  }

  const submit = async (credentials: { email: string; password: string }) => {
    setLoading(true)
    setError('')

    try {
      const usuario = await login(credentials)
      navigate(roleHome(usuario.rol), { replace: true })
    } catch (caught) {
      setError(getApiError(caught))
    } finally {
      setLoading(false)
    }
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void submit({ email: email.trim(), password })
  }

  const quickLogin = (demoEmail: string) => {
    setEmail(demoEmail)
    setPassword('secret123')
    void submit({ email: demoEmail, password: 'secret123' })
  }

  return (
    <AuthShell>
      <div>
        <p className="text-[11px] font-bold tracking-[0.22em] text-gold uppercase">Bienvenido</p>
        <h1 className="mt-2 font-display text-5xl leading-none tracking-wide text-cream">
          Inicia sesión
        </h1>
        <p className="mt-3 text-sm text-muted">
          Accede al panel para gestionar la agenda, clientes y reservas de Blackhound.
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

          <Field label="Contraseña" required>
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-muted transition hover:text-cream"
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>

          <div className="flex justify-end">
            <Link
              to="/recuperar-password"
              className="text-xs font-bold text-gold transition hover:text-gold-soft"
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </div>

          {error && <Alert tone="error">{error}</Alert>}

          <Button type="submit" loading={loading} className="w-full" icon={<ArrowRight className="size-4" />}>
            Entrar al panel
          </Button>
        </form>

        <div className="mt-7 rounded-2xl border border-line/80 bg-smoke/50 p-4">
          <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-muted uppercase">
            <ShieldCheck className="size-3.5 text-gold" />
            Acceso de demostración
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {demoAccounts.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => quickLogin(account.email)}
                disabled={loading}
                className="rounded-lg border border-line bg-coal px-2 py-2 text-xs font-bold text-cream transition hover:border-gold/50 hover:text-gold-soft disabled:opacity-50"
              >
                {account.label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted/80">
            Contraseña demo: <span className="font-mono text-cream/90">secret123</span>
          </p>
        </div>

        <p className="mt-6 text-center text-sm text-muted">
          ¿Eres cliente nuevo?{' '}
          <Link to="/registro" className="font-bold text-gold transition hover:text-gold-soft">
            Crea tu cuenta
          </Link>
        </p>
      </div>
    </AuthShell>
  )
}
