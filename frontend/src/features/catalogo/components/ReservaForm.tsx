import { CalendarCheck, CheckCircle2, Clock3, Scissors, UserRound } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Avatar } from '@/shared/components/Avatar'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { DatePickerDias } from '@/shared/components/DatePickerDias'
import { EmptyState } from '@/shared/components/EmptyState'
import { Field, Input, Select } from '@/shared/components/Field'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import {
  buildDateTime,
  formatCurrency,
  formatDate,
  formatDuration,
  isValidBoliviaPhone,
  nextOpenDayISO,
  normalizePhone,
} from '@/shared/lib/format'
import { AVISO_CANCELACION } from '@/shared/lib/politicas'
import { precioConPromocion, promocionVigente } from '@/shared/lib/promociones'
import { confirmarAccion } from '@/shared/lib/sweetAlert'
import type { Catalogo, Disponibilidad, Empleado, Servicio } from '@/shared/types'
import { useAuth } from '@/features/auth/context/AuthContext'
import { catalogoApi, type ReservaResponse } from '@/features/catalogo/api'
import { portalApi } from '@/features/portal/api'

function scrollToSchedule(element: HTMLDivElement | null) {
  window.requestAnimationFrame(() => {
    element?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
}

type ServicioAviso = {
  servicioId: number
  servicioNombre: string
  empleadoId: number
  empleadoNombre: string
}

export function ReservaForm({
  catalogo,
  initialServiceId,
  initialEmpleadoId,
  empleadoSelectionVersion = 0,
}: {
  catalogo: Catalogo
  initialServiceId?: number
  initialEmpleadoId?: number
  empleadoSelectionVersion?: number
}) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const cliente = user?.rol === 'cliente' && user.email_verified ? user.cliente ?? null : null
  const [servicioId, setServicioId] = useState(initialServiceId ?? 0)
  const [fecha, setFecha] = useState(nextOpenDayISO())
  const [empleadoId, setEmpleadoId] = useState<number | null>(initialEmpleadoId ?? null)
  const [hora, setHora] = useState('')
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')
  const [consentimiento, setConsentimiento] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<ReservaResponse | null>(null)
  const [avisoServicio, setAvisoServicio] = useState<ServicioAviso | null>(null)
  const horarioRef = useRef<HTMLDivElement>(null)
  const listaHorariosRef = useRef<HTMLDivElement>(null)
  const servicioIdRef = useRef(servicioId)
  const empleadoIdRef = useRef(empleadoId)
  const lastSelectionVersionRef = useRef(0)

  useEffect(() => {
    if (!cliente) return

    setNombre(cliente.nombre ?? '')
    setTelefono(cliente.telefono ?? '')
    setEmail(cliente.email ?? '')

    if (cliente.consentimiento_aceptado) {
      setConsentimiento(true)
    }
  }, [cliente])

  const {
    data: disponibilidad,
    loading: loadingDisponibilidad,
    error: disponibilidadError,
  } = useApiData<Disponibilidad>(
    () => catalogoApi.getDisponibilidad(servicioId, fecha),
    [servicioId, fecha],
    servicioId > 0 && Boolean(fecha),
  )

  useEffect(() => {
    servicioIdRef.current = servicioId
  }, [servicioId])

  useEffect(() => {
    empleadoIdRef.current = empleadoId
  }, [empleadoId])

  useEffect(() => {
    if (!initialServiceId) return

    const barberoId = empleadoIdRef.current
    const barbero = barberoId
      ? catalogo.barberos.find((item) => item.id === barberoId)
      : null
    const serviciosBarbero = barbero?.servicios ?? []

    if (barbero && !serviciosBarbero.some((item) => item.id === initialServiceId)) {
      const servicioAnterior = catalogo.servicios.find((item) => item.id === initialServiceId)
      setEmpleadoId(null)
      setHora('')
      setAvisoServicio({
        servicioId: initialServiceId,
        servicioNombre: servicioAnterior?.nombre ?? 'ese servicio',
        empleadoId: barbero.id,
        empleadoNombre: barbero.nombre,
      })
    } else {
      setAvisoServicio(null)
    }

    setServicioId(initialServiceId)
  }, [initialServiceId, catalogo])

  useEffect(() => {
    setHora('')
  }, [servicioId, fecha])

  useEffect(() => {
    window.requestAnimationFrame(() => {
      listaHorariosRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    })
  }, [empleadoId, servicioId, fecha])

  useEffect(() => {
    if (!empleadoSelectionVersion || lastSelectionVersionRef.current === empleadoSelectionVersion) {
      return
    }

    lastSelectionVersionRef.current = empleadoSelectionVersion

    const nextEmpleadoId = initialEmpleadoId ?? null
    const servicioActualId = servicioIdRef.current
    setEmpleadoId(nextEmpleadoId)
    setHora('')

    if (nextEmpleadoId && servicioActualId) {
      const barbero = catalogo.barberos.find((item) => item.id === nextEmpleadoId)
      const serviciosBarbero = barbero?.servicios ?? []

      if (!serviciosBarbero.some((item) => item.id === servicioActualId)) {
        const servicioAnterior = catalogo.servicios.find((item) => item.id === servicioActualId)
        setServicioId(0)
        setAvisoServicio({
          servicioId: servicioActualId,
          servicioNombre: servicioAnterior?.nombre ?? 'ese servicio',
          empleadoId: nextEmpleadoId,
          empleadoNombre: barbero?.nombre ?? 'El barbero',
        })
      } else {
        setAvisoServicio(null)
      }
    } else {
      setAvisoServicio(null)
    }

    scrollToSchedule(horarioRef.current)
  }, [empleadoSelectionVersion, initialEmpleadoId, catalogo])

  useEffect(() => {
    if (!disponibilidad) return
    if (disponibilidad.servicio.id !== servicioId || disponibilidad.fecha !== fecha) return
    if (empleadoId === null) return

    const exists = disponibilidad.empleados_disponibles.some(
      (item) => item.empleado.id === empleadoId,
    )

    if (!exists) {
      setEmpleadoId(null)
      setHora('')
    }
  }, [disponibilidad, servicioId, fecha, empleadoId])

  const barberoSeleccionado = empleadoId
    ? catalogo.barberos.find((item) => item.id === empleadoId) ?? null
    : null
  const serviciosDisponibles = useMemo(
    () => (empleadoId ? barberoSeleccionado?.servicios ?? [] : catalogo.servicios),
    [catalogo.servicios, barberoSeleccionado, empleadoId],
  )
  const empleadosDisponibles = useMemo(() => {
    const empleados = disponibilidad?.empleados_disponibles ?? []

    if (!empleadoId) return empleados

    return [
      ...empleados.filter((item) => item.empleado.id === empleadoId),
      ...empleados.filter((item) => item.empleado.id !== empleadoId),
    ]
  }, [disponibilidad, empleadoId])
  const barberosAlternativos = avisoServicio
    ? catalogo.barberos.filter(
        (barbero) =>
          barbero.id !== avisoServicio.empleadoId &&
          (barbero.servicios ?? []).some((item) => item.id === avisoServicio.servicioId),
      )
    : []
  const barberoAviso = avisoServicio
    ? catalogo.barberos.find((barbero) => barbero.id === avisoServicio.empleadoId) ?? null
    : null
  const serviciosAlternativos = barberoAviso
    ? (barberoAviso.servicios ?? []).filter((item) => item.id !== avisoServicio?.servicioId)
    : []
  const servicio = serviciosDisponibles.find((item) => item.id === servicioId)
  const promoServicio = servicio ? promocionVigente(servicio.promociones, fecha, servicio.id) : null
  const precioOferta = servicio ? precioConPromocion(servicio.precio, promoServicio) : null

  const precioLabel = (item: Servicio) => {
    const promo = promocionVigente(item.promociones, fecha, item.id)
    const oferta = precioConPromocion(item.precio, promo)

    return oferta != null
      ? `${formatCurrency(oferta)} (antes ${formatCurrency(item.precio)})`
      : formatCurrency(item.precio)
  }

  const empleadoSeleccionado =
    disponibilidad?.empleados_disponibles.find((item) => item.empleado.id === empleadoId)
      ?.empleado ?? catalogo.barberos.find((item) => item.id === empleadoId)
  const empleadoEnDisponibilidad = Boolean(
    empleadoId !== null &&
      disponibilidad?.empleados_disponibles.some((item) => item.empleado.id === empleadoId),
  )
  const estadoBarbero = !servicioId
    ? empleadoId && serviciosDisponibles.length === 0
      ? 'Sin servicios asignados'
      : 'Elige un servicio'
    : loadingDisponibilidad
      ? 'Cargando horarios'
      : !empleadoEnDisponibilidad
        ? 'Sin horarios para este servicio'
        : hora
          ? `Turno ${hora}`
          : 'Elige un horario'

  const seleccionarEmpleado = (id: number) => {
    const barbero = catalogo.barberos.find((item) => item.id === id)
    const serviciosBarbero = barbero?.servicios ?? []

    if (servicioId && !serviciosBarbero.some((item) => item.id === servicioId)) {
      const servicioAnterior = catalogo.servicios.find((item) => item.id === servicioId)
      setServicioId(0)
      setAvisoServicio({
        servicioId,
        servicioNombre: servicioAnterior?.nombre ?? 'ese servicio',
        empleadoId: id,
        empleadoNombre: barbero?.nombre ?? 'El barbero',
      })
    } else {
      setAvisoServicio(null)
    }

    if (empleadoId !== id) {
      setEmpleadoId(id)
      setHora('')
    }
    scrollToSchedule(horarioRef.current)
  }

  const seleccionarBarberoParaServicio = (barbero: Empleado, nextServicioId: number) => {
    setEmpleadoId(barbero.id)
    setServicioId(nextServicioId)
    setHora('')
    setAvisoServicio(null)
    scrollToSchedule(horarioRef.current)
  }

  const seleccionarServicioParaBarbero = (nextServicioId: number) => {
    if (!avisoServicio) return
    setEmpleadoId(avisoServicio.empleadoId)
    setServicioId(nextServicioId)
    setHora('')
    setAvisoServicio(null)
    scrollToSchedule(horarioRef.current)
  }

  const quitarFiltroBarbero = () => {
    setEmpleadoId(null)
    setHora('')
    setAvisoServicio(null)
  }

  const resetForm = () => {
    setSuccess(null)
    setFecha(nextOpenDayISO())
    setEmpleadoId(null)
    setHora('')
    setAvisoServicio(null)
    setWebsite('')
    setError('')

    if (cliente) {
      setConsentimiento(Boolean(cliente.consentimiento_aceptado))
    } else {
      setNombre('')
      setTelefono('')
      setEmail('')
      setConsentimiento(false)
    }
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!servicio || !empleadoId || !hora) {
      setError('Selecciona un servicio, barbero y horario para continuar.')
      return
    }

    if (!consentimiento) {
      setError('Debes aceptar el tratamiento de datos para reservar.')
      return
    }

    if (!servicio) {
      setError('Selecciona un servicio para continuar.')
      return
    }

    if (!hora) {
      setError('Selecciona un horario para continuar.')
      return
    }

    let telefonoNormalizado = ''

    if (!cliente) {
      telefonoNormalizado = normalizePhone(telefono)

      if (!isValidBoliviaPhone(telefonoNormalizado)) {
        setError('Ingresa un celular de Bolivia de 8 dígitos (ej. 78138207).')
        return
      }
    }

    const avisoConfirmado = await confirmarAccion({
      title: 'Política de cancelación',
      text: AVISO_CANCELACION,
      icon: 'info',
      confirmButtonText: 'Sí, confirmar reserva',
      cancelButtonText: 'Volver',
    })

    if (!avisoConfirmado) return

    setSaving(true)

    try {
      const response = cliente
        ? await portalApi.crearReserva({
            empleado_id: empleadoId,
            servicio_id: servicio.id,
            fecha_hora_inicio: buildDateTime(fecha, hora),
            consentimiento,
          })
        : await catalogoApi.crearReserva({
            nombre: nombre.trim(),
            telefono: telefonoNormalizado,
            email: email.trim() || undefined,
            website,
            consentimiento,
            empleado_id: empleadoId,
            servicio_id: servicio.id,
            fecha_hora_inicio: buildDateTime(fecha, hora),
          })

      setSuccess(response)
    } catch (caught) {
      setError(getApiError(caught))
    } finally {
      setSaving(false)
    }
  }

  if (success) {
    const avisoCancelacion = success.aviso_cancelacion ?? AVISO_CANCELACION

    return (
      <Card className="mx-auto max-w-2xl overflow-hidden border-success/25">
        <div className="border-b border-line/70 bg-success/8 p-6 text-center sm:p-8">
          <span className="mx-auto grid size-16 place-items-center rounded-full border border-success/30 bg-success/10 text-success">
            <CheckCircle2 className="size-8" />
          </span>
          <h3 className="mt-4 font-display text-4xl tracking-wide text-cream">
            {cliente ? 'Reserva confirmada' : 'Reserva registrada'}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            {cliente
              ? 'Tu cita quedó confirmada. Te esperamos en Blackhound.'
              : email.trim()
                ? `Te enviamos un enlace de verificación a ${email.trim()}. Ábrelo para confirmar tu cita.`
                : 'Te enviamos un enlace de verificación por WhatsApp. Ábrelo para confirmar tu cita.'}
          </p>
        </div>

        <div className="space-y-4 p-6 sm:p-8">
          <div className="grid gap-3 sm:grid-cols-2">
            <InfoItem label="Fecha" value={formatDate(fecha, true)} />
            <InfoItem label="Hora" value={hora} />
            <InfoItem label="Servicio" value={servicio?.nombre ?? 'Servicio'} />
            <InfoItem label="Barbero" value={success.data.empleado?.nombre ?? 'Por asignar'} />
          </div>

          {cliente ? (
            <div className="rounded-xl border border-success/25 bg-success/8 p-4">
              <p className="text-[11px] font-bold tracking-[0.18em] text-success uppercase">
                Cita confirmada
              </p>
              <p className="mt-2 text-sm text-muted">
                No necesitas verificar nada más. Tu reserva ya está registrada a tu nombre.
              </p>
              <p className="mt-2 text-xs text-muted">
                Puedes revisarla o cancelarla desde Mis citas.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-gold/20 bg-gold/5 p-4">
              <p className="text-[11px] font-bold tracking-[0.18em] text-gold uppercase">
                Confirma desde {email.trim() ? 'tu correo' : 'tu WhatsApp'}
              </p>
              <p className="mt-2 text-sm text-muted">
                {email.trim()
                  ? `Abre el correo enviado a ${email.trim()} y pulsa "Confirmar reserva".`
                  : 'Abre el mensaje enviado a tu WhatsApp y pulsa el enlace de confirmación.'}
              </p>
              <p className="mt-2 text-xs text-muted">
                La cita queda pendiente hasta que confirmes. El enlace expira automáticamente.
              </p>
            </div>
          )}

          <div className="rounded-xl border border-gold/25 bg-gold/5 p-4">
            <p className="text-[11px] font-bold tracking-[0.18em] text-gold uppercase">
              Política de cancelación
            </p>
            <p className="mt-2 text-xs text-muted">{avisoCancelacion}</p>
          </div>

          {cliente && (
            <Button className="w-full" onClick={() => navigate('/app/mis-citas')}>
              Ver mis citas
            </Button>
          )}

          <Button className="w-full" variant={cliente ? 'outline' : 'primary'} onClick={resetForm}>
            Hacer otra reserva
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <Card className="overflow-hidden border-line/90">
      <div className="border-b border-line/70 bg-coal/70 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-[0.2em] text-gold uppercase">Reserva en línea</p>
            <h3 className="mt-1 font-display text-3xl tracking-wide text-cream">
              Elige tu próximo look
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted">
            <span className="grid size-7 place-items-center rounded-full bg-gold/10 text-gold">1</span>
            <span className="h-px w-5 bg-line" />
            <span className="grid size-7 place-items-center rounded-full bg-white/5 text-muted">2</span>
            <span className="h-px w-5 bg-line" />
            <span className="grid size-7 place-items-center rounded-full bg-white/5 text-muted">3</span>
          </div>
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-5 p-5 sm:p-6">
        {avisoServicio && (
          <Alert tone="info" onClose={() => setAvisoServicio(null)}>
            <p className="font-bold text-cream">
              {avisoServicio.empleadoNombre} no realiza {avisoServicio.servicioNombre}.
            </p>
            <p className="mt-1 text-xs text-muted">
              Quizá quieres otro servicio de su lista o cambiar de barbero.
            </p>
            {serviciosAlternativos.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold tracking-[0.14em] text-gold-soft uppercase">
                  Otros servicios de {avisoServicio.empleadoNombre}:
                </span>
                {serviciosAlternativos.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => seleccionarServicioParaBarbero(item.id)}
                    className="rounded-lg border border-line bg-coal px-2.5 py-1 text-[11px] font-bold text-cream transition hover:border-gold/50 hover:text-gold-soft"
                  >
                    {item.nombre}
                  </button>
                ))}
              </div>
            )}
            {barberosAlternativos.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold tracking-[0.14em] text-gold-soft uppercase">
                  Otros barberos:
                </span>
                {barberosAlternativos.map((barbero) => (
                  <button
                    key={barbero.id}
                    type="button"
                    onClick={() => seleccionarBarberoParaServicio(barbero, avisoServicio.servicioId)}
                    className="rounded-lg border border-gold/30 bg-gold/10 px-2.5 py-1 text-[11px] font-bold text-cream transition hover:border-gold/60 hover:text-gold-soft"
                  >
                    {barbero.nombre}
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-muted">
                No hay otro barbero disponible para ese servicio.
              </p>
            )}
          </Alert>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Field label="Servicio" required>
              <Select
                value={servicioId || ''}
                onChange={(event) => {
                  setServicioId(Number(event.target.value))
                  setAvisoServicio(null)
                }}
                required
              >
                <option value="">Selecciona un servicio</option>
                {serviciosDisponibles.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nombre} · {precioLabel(item)} · {formatDuration(item.duracion_min)}
                  </option>
                ))}
                {empleadoId && serviciosDisponibles.length === 0 && (
                  <option value="" disabled>
                    Este barbero no tiene servicios asignados
                  </option>
                )}
              </Select>
            </Field>
            {empleadoId && barberoSeleccionado && (
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <p className="text-[11px] text-muted">
                  Mostrando solo los servicios de{' '}
                  <span className="font-semibold text-cream">{barberoSeleccionado.nombre}</span>.
                </p>
                <button
                  type="button"
                  onClick={quitarFiltroBarbero}
                  className="shrink-0 text-[11px] font-bold text-gold transition hover:text-gold-soft"
                >
                  Ver todos
                </button>
              </div>
            )}
          </div>

          <Field label="Fecha" required>
            <DatePickerDias value={fecha} onChange={setFecha} />
          </Field>
        </div>

        {servicio && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line/70 bg-ink/40 px-3.5 py-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5 font-semibold text-cream">
              <Scissors className="size-3.5 text-gold" />
              {servicio.nombre}
            </span>
            <span className="text-line">|</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="size-3.5" />
              {formatDuration(servicio.duracion_min)}
            </span>
            <span className="text-line">|</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-gold-soft">
              {precioOferta != null ? (
                <>
                  <s className="font-normal text-muted/70">{formatCurrency(servicio.precio)}</s>
                  {formatCurrency(precioOferta)}
                  <span className="rounded-full border border-gold/40 bg-gold/10 px-1.5 py-0.5 text-[10px] font-bold text-gold">
                    -{promoServicio?.porcentaje_descuento}%
                  </span>
                </>
              ) : (
                formatCurrency(servicio.precio)
              )}
            </span>
          </div>
        )}

        <div ref={horarioRef}>
          <p className="mb-2 text-xs font-bold tracking-wide text-muted uppercase">
            Barbero y horario
          </p>

          {empleadoSeleccionado && (
            <div className="mb-3 flex items-center gap-3 rounded-xl border border-gold/30 bg-gold/5 px-3.5 py-3">
              <Avatar name={empleadoSeleccionado.nombre} src={empleadoSeleccionado.foto} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold tracking-[0.16em] text-gold uppercase">
                  Barbero seleccionado
                </p>
                <p className="truncate text-sm font-bold text-cream">
                  {empleadoSeleccionado.nombre}
                </p>
              </div>
              <span className="text-right text-[11px] font-semibold text-muted">
                {estadoBarbero}
              </span>
            </div>
          )}

          {!servicioId ? (
            <div className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
              Selecciona un servicio para ver los horarios disponibles.
            </div>
          ) : loadingDisponibilidad ? (
            <Spinner className="py-8" />
          ) : disponibilidadError ? (
            <Alert tone="error">{disponibilidadError}</Alert>
          ) : !disponibilidad || disponibilidad.empleados_disponibles.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck className="size-5" />}
              title="Sin horarios disponibles"
              description="Prueba con otra fecha o selecciona un servicio diferente."
              className="py-8"
            />
          ) : (
            <div
              ref={listaHorariosRef}
              className="max-h-[22rem] space-y-3 overflow-y-auto pr-1 scrollbar-thin"
            >
              {empleadosDisponibles.map((item) => (
                <EmployeeSlots
                  key={item.empleado.id}
                  empleado={item.empleado}
                  turnos={item.horarios_libres.turnos}
                  turnosOcupados={item.horarios_libres.turnos_ocupados ?? []}
                  selectedEmployee={empleadoId === item.empleado.id}
                  selectedTime={empleadoId === item.empleado.id ? hora : ''}
                  onSelectEmployee={() => seleccionarEmpleado(item.empleado.id)}
                  onSelect={(selectedHora) => {
                    setEmpleadoId(item.empleado.id)
                    setHora(selectedHora)
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {cliente ? (
          <div className="rounded-xl border border-gold/25 bg-gold/5 p-4">
            <p className="text-[11px] font-bold tracking-[0.18em] text-gold uppercase">
              Reservando como
            </p>
            <p className="mt-1 text-sm font-bold text-cream">{cliente.nombre}</p>
            <p className="mt-0.5 text-xs text-muted">
              {[cliente.email, cliente.telefono].filter(Boolean).join(' · ') || 'Datos de tu cuenta'}
            </p>
            <p className="mt-2 text-[11px] text-muted">
              Usamos los datos de tu cuenta. No necesitas escribirlos otra vez.
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre completo" required>
                <Input
                  placeholder="Tu nombre"
                  value={nombre}
                  onChange={(event) => setNombre(event.target.value)}
                  required
                />
              </Field>
              <Field
                label="WhatsApp"
                hint="Celular de Bolivia, 8 dígitos. Ej. +591 78138207"
                required
              >
                <Input
                  type="tel"
                  inputMode="tel"
                  placeholder="+591 78138207"
                  value={telefono}
                  onChange={(event) => setTelefono(event.target.value)}
                  required
                />
              </Field>
            </div>

            <Field label="Correo electrónico" hint="Opcional, para enviarte la confirmación.">
              <Input
                type="email"
                placeholder="tu@correo.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>
          </>
        )}

        <input
          type="text"
          name="website"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
          className="hidden"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-ink/40 p-3.5">
          <input
            type="checkbox"
            checked={consentimiento}
            onChange={(event) => setConsentimiento(event.target.checked)}
            className="mt-0.5 size-4 accent-gold"
          />
          <span className="text-xs leading-relaxed text-muted">
            Autorizo el tratamiento de mis datos personales para gestionar esta reserva y recibir
            recordatorios relacionados.
          </span>
        </label>

        {servicio && empleadoSeleccionado && (
          <div className="rounded-xl border border-gold/25 bg-gold/5 p-4">
            <p className="text-[11px] font-bold tracking-[0.18em] text-gold uppercase">Tu selección</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-cream">
              <span className="inline-flex items-center gap-1.5">
                <Scissors className="size-4 text-gold" />
                {servicio.nombre}
              </span>
              <span className="text-line">|</span>
              <span className="inline-flex items-center gap-1.5">
                <UserRound className="size-4 text-gold" />
                {empleadoSeleccionado.nombre}
              </span>
              <span className="text-line">|</span>
              <span>{hora ? `${formatDate(fecha)} · ${hora}` : 'Selecciona un horario'}</span>
              <span className="text-line">|</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-gold-soft">
                {precioOferta != null ? (
                  <>
                    <s className="font-normal text-muted/70">{formatCurrency(servicio.precio)}</s>
                    {formatCurrency(precioOferta)}
                  </>
                ) : (
                  formatCurrency(servicio.precio)
                )}
              </span>
            </div>
          </div>
        )}

        {error && <Alert tone="error">{error}</Alert>}

        <Button
          type="submit"
          size="lg"
          loading={saving}
          className="w-full"
          icon={<CalendarCheck className="size-4" />}
        >
          Confirmar reserva
        </Button>
        <p className="text-center text-[11px] text-muted/70">
          {cliente
            ? 'Tu cita se confirma al instante con los datos de tu cuenta.'
            : 'Al reservar recibirás un enlace de verificación por correo o WhatsApp. La cita queda pendiente hasta que confirmes.'}
        </p>
      </form>
    </Card>
  )
}

function EmployeeSlots({
  empleado,
  turnos,
  turnosOcupados,
  selectedEmployee,
  selectedTime,
  onSelectEmployee,
  onSelect,
}: {
  empleado: Empleado
  turnos: string[]
  turnosOcupados: string[]
  selectedEmployee: boolean
  selectedTime: string
  onSelectEmployee: () => void
  onSelect: (hora: string) => void
}) {
  const horarios = [
    ...turnos.map((hora) => ({ hora, ocupado: false })),
    ...turnosOcupados.map((hora) => ({ hora, ocupado: true })),
  ].sort((a, b) => a.hora.localeCompare(b.hora))

  return (
    <div
      className={`rounded-xl border p-3 transition ${
        selectedEmployee ? 'border-gold/40 bg-gold/5' : 'border-line/70 bg-ink/30'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onSelectEmployee}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/50"
          aria-pressed={selectedEmployee}
          aria-label={`Seleccionar a ${empleado.nombre}`}
        >
          <Avatar name={empleado.nombre} src={empleado.foto} size="sm" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold text-cream">{empleado.nombre}</span>
            <span className="block text-[11px] text-muted">
              {empleado.calificacion_promedio
                ? `${empleado.calificacion_promedio.toFixed(1)} ★`
                : 'Barbero del equipo'}
            </span>
          </span>
        </button>
        <span className="text-[10px] font-bold tracking-wide text-muted uppercase">
          {selectedEmployee ? 'Elegido' : `${turnos.length} horarios`}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {horarios.map(({ hora, ocupado }) => (
          <button
            key={hora}
            type="button"
            disabled={ocupado}
            title={ocupado ? 'Horario ocupado' : `Seleccionar ${hora}`}
            aria-label={ocupado ? `${hora} ocupado` : `Seleccionar ${hora}`}
            onClick={() => onSelect(hora)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              ocupado
                ? 'cursor-not-allowed border-line/40 bg-ink/40 text-muted/40 line-through'
                : selectedEmployee && selectedTime === hora
                  ? 'border-gold bg-gold text-ink'
                  : 'border-line bg-coal text-muted hover:border-gold/40 hover:text-cream'
            }`}
          >
            {hora}
          </button>
        ))}
      </div>

      {turnosOcupados.length > 0 && (
        <p className="mt-2 text-[10px] text-muted/70">
          Los horarios tachados ya están ocupados.
        </p>
      )}
    </div>
  )
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line/70 bg-ink/40 p-3">
      <p className="text-[10px] font-bold tracking-[0.18em] text-muted uppercase">{label}</p>
      <p className="mt-1 text-sm font-semibold text-cream">{value}</p>
    </div>
  )
}




