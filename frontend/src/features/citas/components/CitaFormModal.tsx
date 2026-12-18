import { CalendarPlus, Clock3, UserRound } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Button } from '@/shared/components/Button'
import { DatePickerDias } from '@/shared/components/DatePickerDias'
import { Field, Select } from '@/shared/components/Field'
import { Modal } from '@/shared/components/Modal'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import {
  buildDateTime,
  formatCurrency,
  formatDate,
  formatPhone,
  nextOpenDayISO,
} from '@/shared/lib/format'
import { AVISO_CANCELACION } from '@/shared/lib/politicas'
import { confirmarAccion } from '@/shared/lib/sweetAlert'
import type { Cita, Disponibilidad } from '@/shared/types'
import { catalogoApi } from '@/features/catalogo/api'
import { citasApi } from '@/features/citas/api'
import { clientesApi } from '@/features/clientes/api'
import { useAuth } from '@/features/auth/context/AuthContext'

export function CitaFormModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated: (cita: Cita) => void
}) {
  const { user } = useAuth()
  const esBarbero = user?.rol === 'trabajador'
  const empleadoPropioId = user?.empleado?.id
  const clientes = useApiData(() => clientesApi.opciones(), [open], open)
  const catalogo = useApiData(() => catalogoApi.getCatalogo(), [open], open)

  const [clienteId, setClienteId] = useState<number | ''>('')
  const [servicioId, setServicioId] = useState<number | ''>('')
  const [fecha, setFecha] = useState(nextOpenDayISO())
  const [empleadoId, setEmpleadoId] = useState<number | ''>('')
  const [hora, setHora] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const disponibilidad = useApiData<Disponibilidad>(
    () => catalogoApi.getDisponibilidad(Number(servicioId), fecha),
    [servicioId, fecha, open],
    open && Boolean(servicioId) && Boolean(fecha),
  )

  useEffect(() => {
    if (!open) return

    setClienteId('')
    setServicioId('')
    setFecha(nextOpenDayISO())
    setEmpleadoId(esBarbero ? (empleadoPropioId ?? '') : '')
    setHora('')
    setError('')
  }, [open, esBarbero, empleadoPropioId])

  useEffect(() => {
    setEmpleadoId(esBarbero ? (empleadoPropioId ?? '') : '')
    setHora('')
  }, [servicioId, fecha, esBarbero, empleadoPropioId])

  const servicio = catalogo.data?.servicios.find((item) => item.id === Number(servicioId))
  const empleadosDisponibles = (disponibilidad.data?.empleados_disponibles ?? []).filter(
    (item) => !esBarbero || item.empleado.id === empleadoPropioId,
  )
  const empleadoSeleccionado = empleadosDisponibles.find(
    (item) => item.empleado.id === Number(empleadoId),
  )

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!clienteId || !servicioId || !empleadoId || !hora) {
      setError('Completa cliente, servicio, barbero y horario.')
      return
    }

    const avisoConfirmado = await confirmarAccion({
      title: 'Política de cancelación',
      text: AVISO_CANCELACION,
      icon: 'info',
      confirmButtonText: 'Sí, crear cita',
      cancelButtonText: 'Volver',
    })

    if (!avisoConfirmado) return

    setSaving(true)

    try {
      const cita = await citasApi.create({
        cliente_id: Number(clienteId),
        servicio_id: Number(servicioId),
        empleado_id: Number(empleadoId),
        fecha_hora_inicio: buildDateTime(fecha, hora),
      })
      onCreated(cita)
      onClose()
    } catch (caught) {
      setError(getApiError(caught))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nueva cita"
      description="Crea una cita manual para un cliente registrado."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Cliente" required>
          <Select
            value={clienteId}
            onChange={(event) => setClienteId(Number(event.target.value))}
            disabled={clientes.loading}
            required
          >
            <option value="">{clientes.loading ? 'Cargando clientes...' : 'Selecciona un cliente'}</option>
            {clientes.data?.map((cliente) => (
              <option key={cliente.id} value={cliente.id}>
                {cliente.nombre}
                {cliente.telefono ? ` - ${formatPhone(cliente.telefono)}` : ''}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Servicio" required>
          <Select
            value={servicioId}
            onChange={(event) => setServicioId(Number(event.target.value))}
            disabled={catalogo.loading}
            required
          >
            <option value="">Selecciona un servicio</option>
            {catalogo.data?.servicios.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nombre} - {formatCurrency(item.precio)}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Fecha" required>
          <DatePickerDias value={fecha} onChange={setFecha} count={30} />
        </Field>

        {servicio && (
          <div className="flex items-center gap-2 rounded-xl border border-line/70 bg-ink/40 px-3.5 py-2.5 text-xs text-muted">
            <Clock3 className="size-3.5 text-gold" />
            {servicio.duracion_min} minutos - {formatCurrency(servicio.precio)}
          </div>
        )}

        {esBarbero && (
          <div className="flex items-center gap-2 rounded-xl border border-gold/20 bg-gold/5 px-3.5 py-2.5 text-xs text-muted">
            <UserRound className="size-3.5 text-gold" />
            La cita se asignará a tu perfil:
            <span className="font-semibold text-cream">
              {user?.empleado?.nombre ?? 'tu usuario'}
            </span>
          </div>
        )}

        {!servicioId ? (
          <div className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-xs text-muted">
            Selecciona un servicio para consultar la disponibilidad.
          </div>
        ) : disponibilidad.loading ? (
          <Spinner className="py-6" />
        ) : disponibilidad.error ? (
          <Alert tone="error">{disponibilidad.error}</Alert>
        ) : empleadosDisponibles.length === 0 ? (
          <Alert tone="info">
            {esBarbero
              ? `No tienes disponibilidad para ${formatDate(fecha)} con este servicio. Prueba otra fecha o servicio.`
              : `No hay barberos disponibles para ${formatDate(fecha)}. Prueba otra fecha.`}
          </Alert>
        ) : (
          <div className={esBarbero ? '' : 'grid gap-4 sm:grid-cols-2'}>
            {!esBarbero && (
              <Field label="Barbero" required>
                <Select
                  value={empleadoId}
                  onChange={(event) => {
                    setEmpleadoId(Number(event.target.value))
                    setHora('')
                  }}
                  required
                >
                  <option value="">Selecciona un barbero</option>
                  {empleadosDisponibles.map((item) => (
                    <option key={item.empleado.id} value={item.empleado.id}>
                      {item.empleado.nombre} - {item.horarios_libres.turnos.length} turnos
                    </option>
                  ))}
                </Select>
              </Field>
            )}

            <Field label="Horario" required>
              <Select
                value={hora}
                onChange={(event) => setHora(event.target.value)}
                disabled={!empleadoSeleccionado}
                required
              >
                <option value="">
                  {empleadoSeleccionado ? 'Selecciona un horario' : 'Elige un barbero primero'}
                </option>
                {empleadoSeleccionado?.horarios_libres.turnos.map((turno) => (
                  <option key={turno} value={turno}>
                    {turno}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        )}

        {error && <Alert tone="error">{error}</Alert>}

        <div className="flex gap-2 pt-1">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            className="flex-1"
            loading={saving}
            icon={<CalendarPlus className="size-4" />}
          >
            Crear cita
          </Button>
        </div>
      </form>
    </Modal>
  )
}
