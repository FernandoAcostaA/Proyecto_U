import { CalendarCheck, CheckCircle2, Clock3, Scissors, UserRound } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Avatar } from '@/shared/components/Avatar'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { EmptyState } from '@/shared/components/EmptyState'
import { Field, Input, Select } from '@/shared/components/Field'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import {
  addDaysISO,
  buildDateTime,
  formatCurrency,
  formatDate,
  formatDuration,
  isValidBoliviaPhone,
  normalizePhone,
  todayISO,
} from '@/shared/lib/format'
import type { Catalogo, Disponibilidad, Empleado } from '@/shared/types'
import { catalogoApi, type ReservaResponse } from '@/features/catalogo/api'

export function ReservaForm({
  catalogo,
  initialServiceId,
  initialEmpleadoId,
}: {
  catalogo: Catalogo
  initialServiceId?: number
  initialEmpleadoId?: number
}) {
  const [servicioId, setServicioId] = useState(initialServiceId ?? 0)
  const [fecha, setFecha] = useState(addDaysISO(todayISO(), 1))
  const [empleadoId, setEmpleadoId] = useState<number | null>(null)
  const [hora, setHora] = useState('')
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [email, setEmail] = useState('')
  const [consentimiento, setConsentimiento] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<ReservaResponse | null>(null)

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
    if (initialServiceId) {
      setServicioId(initialServiceId)
    }
  }, [initialServiceId])

  useEffect(() => {
    setEmpleadoId(null)
    setHora('')
  }, [servicioId, fecha])

  useEffect(() => {
    if (!initialEmpleadoId || !disponibilidad) return

    const exists = disponibilidad.empleados_disponibles.some(
      (item) => item.empleado.id === initialEmpleadoId,
    )

    if (exists) {
      setEmpleadoId((current) => current ?? initialEmpleadoId)
    }
  }, [disponibilidad, initialEmpleadoId])

  const servicio = catalogo.servicios.find((item) => item.id === servicioId)
  const empleadoSeleccionado = disponibilidad?.empleados_disponibles.find(
    (item) => item.empleado.id === empleadoId,
  )?.empleado

  const resetForm = () => {
    setSuccess(null)
    setEmpleadoId(null)
    setHora('')
    setNombre('')
    setTelefono('')
    setEmail('')
    setConsentimiento(false)
    setError('')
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

    const telefonoNormalizado = normalizePhone(telefono)

    if (!isValidBoliviaPhone(telefonoNormalizado)) {
      setError('Ingresa un celular de Bolivia de 8 dígitos (ej. 78138207).')
      return
    }

    setSaving(true)

    try {
      const response = await catalogoApi.crearReserva({
        nombre: nombre.trim(),
        telefono: telefonoNormalizado,
        email: email.trim() || undefined,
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
    return (
      <Card className="mx-auto max-w-2xl overflow-hidden border-success/25">
        <div className="border-b border-line/70 bg-success/8 p-6 text-center sm:p-8">
          <span className="mx-auto grid size-16 place-items-center rounded-full border border-success/30 bg-success/10 text-success">
            <CheckCircle2 className="size-8" />
          </span>
          <h3 className="mt-4 font-display text-4xl tracking-wide text-cream">
            Reserva registrada
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            {success.message} Revisa tu WhatsApp: te enviaremos el enlace para confirmar la
            reserva.
          </p>
        </div>

        <div className="space-y-4 p-6 sm:p-8">
          <div className="grid gap-3 sm:grid-cols-2">
            <InfoItem label="Fecha" value={formatDate(fecha, true)} />
            <InfoItem label="Hora" value={hora} />
            <InfoItem label="Servicio" value={servicio?.nombre ?? 'Servicio'} />
            <InfoItem label="Barbero" value={success.data.empleado?.nombre ?? 'Por asignar'} />
          </div>

          <div className="rounded-xl border border-gold/20 bg-gold/5 p-4">
            <p className="text-[11px] font-bold tracking-[0.18em] text-gold uppercase">
              Enlace de verificación
            </p>
            <a
              href={success.verificacion.url}
              target="_blank"
              rel="noreferrer"
              className="mt-2 block break-all text-sm font-semibold text-cream underline decoration-gold/40 underline-offset-4 transition hover:text-gold"
            >
              {success.verificacion.url}
            </a>
            <p className="mt-2 text-xs text-muted">
              Este enlace es de uso único y expira automáticamente.
            </p>
          </div>

          <Button className="w-full" onClick={resetForm}>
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Servicio" required>
            <Select
              value={servicioId || ''}
              onChange={(event) => setServicioId(Number(event.target.value))}
              required
            >
              <option value="">Selecciona un servicio</option>
              {catalogo.servicios.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre} · {formatCurrency(item.precio)} · {item.duracion_min} min
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Fecha" required>
            <Input
              type="date"
              min={todayISO()}
              value={fecha}
              onChange={(event) => setFecha(event.target.value)}
              required
            />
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
            <span className="font-semibold text-gold-soft">{formatCurrency(servicio.precio)}</span>
          </div>
        )}

        <div>
          <p className="mb-2 text-xs font-bold tracking-wide text-muted uppercase">
            Barbero y horario
          </p>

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
            <div className="max-h-[22rem] space-y-3 overflow-y-auto pr-1 scrollbar-thin">
              {disponibilidad.empleados_disponibles.map((item) => (
                <EmployeeSlots
                  key={item.empleado.id}
                  empleado={item.empleado}
                  turnos={item.horarios_libres.turnos}
                  selectedEmployee={empleadoId === item.empleado.id}
                  selectedTime={empleadoId === item.empleado.id ? hora : ''}
                  onSelect={(selectedHora) => {
                    setEmpleadoId(item.empleado.id)
                    setHora(selectedHora)
                  }}
                />
              ))}
            </div>
          )}
        </div>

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

        {servicio && empleadoSeleccionado && hora && (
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
              <span>
                {formatDate(fecha)} · {hora}
              </span>
              <span className="text-line">|</span>
              <span className="font-semibold text-gold-soft">{formatCurrency(servicio.precio)}</span>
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
          Al reservar recibirás un enlace de verificación. La cita queda pendiente hasta confirmar
          tu teléfono.
        </p>
      </form>
    </Card>
  )
}

function EmployeeSlots({
  empleado,
  turnos,
  selectedEmployee,
  selectedTime,
  onSelect,
}: {
  empleado: Empleado
  turnos: string[]
  selectedEmployee: boolean
  selectedTime: string
  onSelect: (hora: string) => void
}) {
  return (
    <div
      className={`rounded-xl border p-3 transition ${
        selectedEmployee ? 'border-gold/40 bg-gold/5' : 'border-line/70 bg-ink/30'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <Avatar name={empleado.nombre} src={empleado.foto} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-cream">{empleado.nombre}</p>
          <p className="text-[11px] text-muted">
            {empleado.calificacion_promedio
              ? `${empleado.calificacion_promedio.toFixed(1)} ★`
              : 'Barbero del equipo'}
          </p>
        </div>
        <span className="text-[10px] font-bold tracking-wide text-muted uppercase">
          {turnos.length} horarios
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {turnos.map((turno) => (
          <button
            key={turno}
            type="button"
            onClick={() => onSelect(turno)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              selectedEmployee && selectedTime === turno
                ? 'border-gold bg-gold text-ink'
                : 'border-line bg-coal text-muted hover:border-gold/40 hover:text-cream'
            }`}
          >
            {turno}
          </button>
        ))}
      </div>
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
