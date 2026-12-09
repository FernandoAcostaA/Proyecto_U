import { ArrowLeft, UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Button } from '@/shared/components/Button'
import { Field, Input } from '@/shared/components/Field'
import { isValidBoliviaPhone, normalizePhone } from '@/shared/lib/format'
import { roleHome } from '@/shared/lib/roles'
import { AuthShell } from '@/features/auth/components/AuthShell'
import { useAuth } from '@/features/auth/context/AuthContext'

export function RegisterPage() {
  const { user, status, register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    nombre: '',
    telefono: '',
    email: '',
    password: '',
    passwordConfirmation: '',
    website: '',
  })
  const [consent, setConsent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (status === 'authenticated' && user) {
    return <Navigate to={roleHome(user.rol)} replace />
  }

  const update = (field: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (form.password !== form.passwordConfirmation) {
      setError('Las contraseñas no coinciden.')
      return
    }

    if (!consent) {
      setError('Debes aceptar el tratamiento de datos para continuar.')
      return
    }

    const telefonoNormalizado = normalizePhone(form.telefono)

    if (!isValidBoliviaPhone(telefonoNormalizado)) {
      setError('Ingresa un celular de Bolivia de 8 dígitos (ej. 78138207).')
      return
    }

    setLoading(true)

    try {
      const usuario = await register({
        nombre: form.nombre.trim(),
        telefono: telefonoNormalizado,
        email: form.email.trim(),
        password: form.password,
        password_confirmation: form.passwordConfirmation,
        consentimiento: consent,
        website: form.website,
      })

      if (usuario.rol === 'cliente' && !usuario.email_verified) {
        navigate(`/verificar-email?email=${encodeURIComponent(usuario.email)}`, { replace: true })
        return
      }

      navigate(roleHome(usuario.rol), { replace: true })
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
          Crea tu cuenta
        </h1>
        <p className="mt-3 text-sm text-muted">
          Reserva tus citas, revisa tu historial y gestiona tus próximas visitas.
        </p>

        <form onSubmit={onSubmit} className="mt-7 space-y-4">
          <Field label="Nombre completo" required>
            <Input
              placeholder="Ej. Ana Pérez"
              autoComplete="name"
              value={form.nombre}
              onChange={(event) => update('nombre', event.target.value)}
              required
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="WhatsApp"
              hint="Celular de Bolivia, 8 dígitos."
              required
            >
              <Input
                type="tel"
                inputMode="tel"
                placeholder="+591 78138207"
                autoComplete="tel"
                value={form.telefono}
                onChange={(event) => update('telefono', event.target.value)}
                required
              />
            </Field>
            <Field label="Correo" required>
              <Input
                type="email"
                placeholder="tu@correo.com"
                autoComplete="email"
                value={form.email}
                onChange={(event) => update('email', event.target.value)}
                required
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contraseña" hint="Mínimo 8 caracteres." required>
              <Input
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(event) => update('password', event.target.value)}
                minLength={8}
                required
              />
            </Field>
            <Field label="Confirmar contraseña" required>
              <Input
                type="password"
                autoComplete="new-password"
                value={form.passwordConfirmation}
                onChange={(event) => update('passwordConfirmation', event.target.value)}
                minLength={8}
                required
              />
            </Field>
          </div>

          <input
            type="text"
            name="website"
            value={form.website}
            onChange={(event) => update('website', event.target.value)}
            className="hidden"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-coal p-3.5">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              className="mt-0.5 size-4 accent-gold"
            />
            <span className="text-xs leading-relaxed text-muted">
              Acepto el tratamiento de mis datos personales para la gestión de reservas,
              recordatorios y atención de citas.
            </span>
          </label>

          {error && <Alert tone="error">{error}</Alert>}

          <Button type="submit" loading={loading} className="w-full" icon={<UserPlus className="size-4" />}>
            Crear cuenta
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="font-bold text-gold transition hover:text-gold-soft">
            Inicia sesión
          </Link>
        </p>
      </div>
    </AuthShell>
  )
}
