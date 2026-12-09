import {
  CalendarCheck,
  CircleCheckBig,
  CircleX,
  Clock3,
  LockKeyhole,
  MessageCircle,
  UserPlus,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { Field, Input } from '@/shared/components/Field'
import { Spinner } from '@/shared/components/Spinner'
import { useAuth } from '@/features/auth/context/AuthContext'
import { catalogoApi, type CuentaReservaInfo } from '../api'

type EstadoConfirmacion = 'confirmada' | 'ya_confirmada' | 'expirada' | 'invalida'

const estados: Record<
  EstadoConfirmacion,
  {
    icon: LucideIcon
    tone: string
    badge: string
    badgeTone: 'success' | 'info' | 'warning' | 'danger'
    title: string
    description: string
  }
> = {
  confirmada: {
    icon: CircleCheckBig,
    tone: 'border-success/30 bg-success/10 text-success',
    badge: 'Confirmada',
    badgeTone: 'success',
    title: '¡Reserva confirmada!',
    description:
      'Tu cita quedó registrada. Te enviamos los detalles y la confirmación por WhatsApp.',
  },
  ya_confirmada: {
    icon: CalendarCheck,
    tone: 'border-sky-400/30 bg-sky-400/10 text-sky-300',
    badge: 'Ya confirmada',
    badgeTone: 'info',
    title: 'Esta reserva ya estaba confirmada',
    description: 'No necesitas hacer nada más. Te esperamos en el horario reservado.',
  },
  expirada: {
    icon: Clock3,
    tone: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
    badge: 'Enlace expirado',
    badgeTone: 'warning',
    title: 'El enlace de confirmación expiró',
    description:
      'El plazo para confirmar esta reserva ya pasó. Puedes agendar una nueva cita en línea.',
  },
  invalida: {
    icon: CircleX,
    tone: 'border-danger/30 bg-danger/10 text-danger',
    badge: 'No válida',
    badgeTone: 'danger',
    title: 'No pudimos confirmar la reserva',
    description:
      'El enlace no es válido o la reserva ya no existe. Intenta agendar una nueva cita.',
  },
}

export function ConfirmacionReservaPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { login } = useAuth()
  const estado = searchParams.get('estado')
  const cuentaToken = searchParams.get('cuenta_token')
  const detalle = estados[estado as EstadoConfirmacion] ?? estados.invalida
  const Icon = detalle.icon
  const mostrarCuenta =
    Boolean(cuentaToken) && (estado === 'confirmada' || estado === 'ya_confirmada')

  const [cuenta, setCuenta] = useState<CuentaReservaInfo | null>(null)
  const [cargandoCuenta, setCargandoCuenta] = useState(mostrarCuenta)
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [creandoCuenta, setCreandoCuenta] = useState(false)
  const [errorCuenta, setErrorCuenta] = useState('')
  const [cuentaCreada, setCuentaCreada] = useState(false)

  useEffect(() => {
    if (!cuentaToken) return

    let active = true
    setCargandoCuenta(true)

    catalogoApi
      .getCuentaReserva(cuentaToken)
      .then((info) => {
        if (active) setCuenta(info)
      })
      .catch((caught) => {
        if (active) setErrorCuenta(getApiError(caught))
      })
      .finally(() => {
        if (active) setCargandoCuenta(false)
      })

    return () => {
      active = false
    }
  }, [cuentaToken])

  const crearCuenta = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!cuentaToken || !cuenta?.email) return

    setErrorCuenta('')

    if (password.length < 8) {
      setErrorCuenta('La contraseña debe tener al menos 8 caracteres.')
      return
    }

    if (password !== passwordConfirmation) {
      setErrorCuenta('Las contraseñas no coinciden.')
      return
    }

    setCreandoCuenta(true)

    try {
      await catalogoApi.crearCuentaReserva(cuentaToken, {
        password,
        password_confirmation: passwordConfirmation,
      })
    } catch (caught) {
      setErrorCuenta(getApiError(caught))
      setCreandoCuenta(false)
      return
    }

    try {
      const usuario = await login({ email: cuenta.email, password })

      if (usuario.email_verified) {
        navigate('/app/mis-citas', { replace: true })
      } else {
        navigate(`/verificar-email?email=${encodeURIComponent(cuenta.email)}`, { replace: true })
      }
    } catch {
      setCuentaCreada(true)
      setErrorCuenta('Tu cuenta fue creada, pero no pudimos iniciar sesión automáticamente.')
    } finally {
      setCreandoCuenta(false)
    }
  }

  return (
    <section className="mx-auto flex min-h-[70vh] w-full max-w-3xl items-center px-4 py-16 sm:px-6">
      <Card className="w-full overflow-hidden">
        <div className="border-b border-line/60 bg-coal/50 px-6 py-10 text-center sm:px-10">
          <div
            className={`mx-auto grid size-20 place-items-center rounded-3xl border ${detalle.tone}`}
          >
            <Icon className="size-10" />
          </div>
          <Badge tone={detalle.badgeTone} className="mt-5">
            {detalle.badge}
          </Badge>
          <h1 className="mt-4 font-display text-4xl leading-none tracking-wide text-cream sm:text-5xl">
            {detalle.title}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
            {detalle.description}
          </p>
        </div>

        {mostrarCuenta && (
          <div className="border-b border-line/60 bg-coal/30 px-6 py-6 sm:px-10">
            {cargandoCuenta ? (
              <Spinner className="py-4" />
            ) : cuenta?.puede_crear && !cuentaCreada ? (
              <>
                <div className="flex items-start gap-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-gold/30 bg-gold/10 text-gold">
                    <UserPlus className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-2xl tracking-wide text-cream">
                      Crea tu cuenta y gestiona tus citas
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      Usa el correo{' '}
                      <span className="font-semibold text-cream">{cuenta.email}</span> para
                      consultar, reprogramar o cancelar tus reservas.
                    </p>
                  </div>
                </div>

                <form onSubmit={crearCuenta} className="mt-5 grid gap-4 sm:grid-cols-2">
                  <Field label="Contraseña" required>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      placeholder="Mínimo 8 caracteres"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                    />
                  </Field>
                  <Field label="Confirmar contraseña" required>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      placeholder="Repite tu contraseña"
                      value={passwordConfirmation}
                      onChange={(event) => setPasswordConfirmation(event.target.value)}
                      required
                    />
                  </Field>

                  {errorCuenta && (
                    <Alert tone="error" className="sm:col-span-2" onClose={() => setErrorCuenta('')}>
                      {errorCuenta}
                    </Alert>
                  )}

                  <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-muted">Puedes omitir este paso y reservar sin cuenta.</p>
                    <Button
                      type="submit"
                      loading={creandoCuenta}
                      icon={<LockKeyhole className="size-4" />}
                    >
                      Crear cuenta
                    </Button>
                  </div>
                </form>
              </>
            ) : cuentaCreada ? (
              <div className="space-y-3">
                <Alert tone="success">
                  Tu cuenta fue creada. Inicia sesión con tu correo y contraseña para ver tus citas.
                </Alert>
                {errorCuenta && (
                  <Alert tone="error" onClose={() => setErrorCuenta('')}>
                    {errorCuenta}
                  </Alert>
                )}
                <Link to="/login">
                  <Button variant="outline" className="w-full sm:w-auto">
                    Ir a iniciar sesión
                  </Button>
                </Link>
              </div>
            ) : cuenta ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-2xl tracking-wide text-cream">
                    {cuenta.motivo === 'sin_email'
                      ? 'No registramos un correo para esta reserva'
                      : 'Ya existe una cuenta con este correo'}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    {cuenta.motivo === 'sin_email'
                      ? 'No es posible crear una cuenta desde esta reserva. Puedes agendar otra cita indicando tu correo.'
                      : 'Inicia sesión para consultar y gestionar tus citas.'}
                  </p>
                </div>
                {cuenta.motivo !== 'sin_email' && (
                  <Link to="/login">
                    <Button variant="outline" className="w-full sm:w-auto">
                      Iniciar sesión
                    </Button>
                  </Link>
                )}
              </div>
            ) : errorCuenta ? (
              <Alert tone="error" onClose={() => setErrorCuenta('')}>
                {errorCuenta}
              </Alert>
            ) : null}
          </div>
        )}

        <div className="flex flex-col gap-3 px-6 py-6 sm:flex-row sm:justify-center sm:px-10">
          <Link to="/#reservar">
            <Button className="w-full" icon={<CalendarCheck className="size-4" />}>
              Reservar otra cita
            </Button>
          </Link>
          <Link to="/">
            <Button variant="outline" className="w-full">
              Volver al inicio
            </Button>
          </Link>
        </div>

        {estado === 'confirmada' && (
          <div className="flex items-start gap-2.5 border-t border-line/60 bg-ink/40 px-6 py-4 text-xs text-muted sm:px-10">
            <MessageCircle className="mt-0.5 size-4 shrink-0 text-gold" />
            <p>
              Si no recibes el mensaje en unos minutos, revisa que tu número de WhatsApp esté
              registrado correctamente o contáctanos por redes sociales.
            </p>
          </div>
        )}
      </Card>
    </section>
  )
}
