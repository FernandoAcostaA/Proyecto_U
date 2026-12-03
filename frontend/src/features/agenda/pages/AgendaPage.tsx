import {
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Alert } from '@/shared/components/Alert'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { EmptyState } from '@/shared/components/EmptyState'
import { PageHeader } from '@/shared/components/PageHeader'
import { Select } from '@/shared/components/Field'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import { getApiError } from '@/shared/api/client'
import { estadoCitaInfo } from '@/shared/lib/citaStatus'
import { confirmarAccion, notificarExito } from '@/shared/lib/sweetAlert'
import {
  addDaysISO,
  endOfWeekISO,
  formatCurrency,
  formatDate,
  formatTime,
  startOfWeekISO,
  todayISO,
} from '@/shared/lib/format'
import type { Cita, EstadoCita } from '@/shared/types'
import { agendaApi } from '@/features/agenda/api'
import type { AgendaParams } from '@/features/agenda/types'
import { citasApi } from '@/features/citas/api'
import { CitaFormModal } from '@/features/citas/components/CitaFormModal'
import { useAuth } from '@/features/auth/context/AuthContext'

type ViewMode = 'day' | 'week'

export function AgendaPage() {
  const { user } = useAuth()
  const esTrabajador = user?.rol === 'trabajador'
  const puedeCrear = user?.rol === 'admin' || esTrabajador
  const [mode, setMode] = useState<ViewMode>('day')
  const [fecha, setFecha] = useState(todayISO())
  const [empleadoId, setEmpleadoId] = useState('')
  const [estado, setEstado] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [actionId, setActionId] = useState<number | null>(null)
  const [actionError, setActionError] = useState('')

  const params = useMemo<AgendaParams>(
    () => ({
      ...(mode === 'day'
        ? { fecha }
        : { desde: startOfWeekISO(fecha), hasta: endOfWeekISO(fecha) }),
      ...(empleadoId ? { empleado_id: Number(empleadoId) } : {}),
      ...(estado ? { estado } : {}),
    }),
    [mode, fecha, empleadoId, estado],
  )

  const agenda = useApiData(() => agendaApi.get(params), [params])
  const empleados = useApiData(() => citasApi.empleados(), [], !esTrabajador)

  const citas = agenda.data?.dias.flatMap((dia) => dia.citas) ?? []
  const total = agenda.data?.total ?? 0
  const rangoLabel =
    mode === 'day'
      ? formatDate(fecha, true)
      : `${formatDate(startOfWeekISO(fecha))} — ${formatDate(endOfWeekISO(fecha))}`

  const move = (direction: number) => {
    setFecha((current) => addDaysISO(current, mode === 'day' ? direction : direction * 7))
  }

  const runAction = async (
    cita: Cita,
    action: () => Promise<unknown>,
    successMessage?: string,
  ) => {
    setActionId(cita.id)
    setActionError('')

    try {
      await action()
      await agenda.reload()
      if (successMessage) notificarExito(successMessage)
    } catch (caught) {
      setActionError(getApiError(caught))
    } finally {
      setActionId(null)
    }
  }

  const cambiarEstado = async (cita: Cita, nuevoEstado: EstadoCita) => {
    if (nuevoEstado === 'cancelada') {
      const confirmado = await confirmarAccion({
        title: '¿Cancelar esta cita?',
        text: 'La cita se marcará como cancelada y no podrá revertirse.',
        confirmButtonText: 'Sí, cancelar cita',
        cancelButtonText: 'Volver',
      })
      if (!confirmado) return
    }

    await runAction(
      cita,
      () => citasApi.cambiarEstado(cita.id, nuevoEstado),
      nuevoEstado === 'cancelada' ? 'Cita cancelada' : 'Cita confirmada',
    )
  }

  const completar = async (cita: Cita) => {
    const confirmado = await confirmarAccion({
      title: '¿Completar esta cita?',
      text: 'Se marcará como completada y se registrará el pago correspondiente.',
      confirmButtonText: 'Sí, completar',
      cancelButtonText: 'Volver',
      icon: 'question',
    })
    if (!confirmado) return

    await runAction(cita, () => citasApi.completar(cita.id), 'Cita completada y pago registrado')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operación diaria"
        title="Agenda"
        description={
          esTrabajador
            ? 'Consulta, crea y actualiza únicamente tus citas.'
            : 'Vista diaria y semanal de las citas, filtrada por barbero o estado.'
        }
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void agenda.reload()}
              icon={<RefreshCw className="size-3.5" />}
            >
              Actualizar
            </Button>
            {puedeCrear && (
              <Button size="sm" onClick={() => setModalOpen(true)} icon={<CalendarPlus className="size-3.5" />}>
                Nueva cita
              </Button>
            )}
          </>
        }
      />

      {(actionError || agenda.error) && (
        <Alert tone="error" onClose={() => setActionError('')}>
          {actionError || agenda.error}
        </Alert>
      )}

      <Card className="p-3.5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => move(-1)}
              className="grid size-9 place-items-center rounded-lg border border-line text-muted transition hover:border-gold/40 hover:text-cream"
              aria-label="Periodo anterior"
            >
              <ChevronLeft className="size-4" />
            </button>
            <div className="min-w-44 text-center">
              <p className="text-sm font-bold text-cream">{rangoLabel}</p>
              <p className="text-[10px] text-muted">{total} citas en el periodo</p>
            </div>
            <button
              type="button"
              onClick={() => move(1)}
              className="grid size-9 place-items-center rounded-lg border border-line text-muted transition hover:border-gold/40 hover:text-cream"
              aria-label="Periodo siguiente"
            >
              <ChevronRight className="size-4" />
            </button>
            <Button size="sm" variant="ghost" onClick={() => setFecha(todayISO())}>
              Hoy
            </Button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex rounded-lg border border-line bg-coal p-1">
              {(['day', 'week'] as ViewMode[]).map((view) => (
                <button
                  key={view}
                  type="button"
                  onClick={() => setMode(view)}
                  className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                    mode === view ? 'bg-gold text-ink' : 'text-muted hover:text-cream'
                  }`}
                >
                  {view === 'day' ? 'Día' : 'Semana'}
                </button>
              ))}
            </div>

            {!esTrabajador && (
              <Select
                value={empleadoId}
                onChange={(event) => setEmpleadoId(event.target.value)}
                className="sm:w-44"
              >
                <option value="">Todos los barberos</option>
                {empleados.data?.map((empleado) => (
                  <option key={empleado.id} value={empleado.id}>
                    {empleado.nombre}
                  </option>
                ))}
              </Select>
            )}

            <Select
              value={estado}
              onChange={(event) => setEstado(event.target.value)}
              className="sm:w-40"
            >
              <option value="">Todos los estados</option>
              <option value="pendiente">Pendiente</option>
              <option value="pendiente_verificacion">Por verificar</option>
              <option value="confirmada">Confirmada</option>
              <option value="completada">Completada</option>
              <option value="cancelada">Cancelada</option>
              <option value="no_asistio">No asistió</option>
            </Select>
          </div>
        </div>
      </Card>

      {agenda.data?.por_empleado.length ? (
        <div className="flex flex-wrap gap-2">
          {agenda.data.por_empleado.map((item) => (
            <span
              key={`${item.empleado.id}-${item.empleado.nombre}`}
              className="rounded-full border border-line bg-smoke/60 px-3 py-1 text-[11px] text-muted"
            >
              <span className="font-bold text-cream">{item.empleado.nombre}</span> · {item.total}
            </span>
          ))}
        </div>
      ) : null}

      {agenda.loading ? (
        <Spinner />
      ) : citas.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="size-5" />}
          title="Agenda libre"
          description="No hay citas en este periodo con los filtros seleccionados."
          action={
            puedeCrear ? (
              <Button size="sm" variant="outline" onClick={() => setModalOpen(true)}>
                Crear una cita
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {agenda.data?.dias.map((dia) => (
            <Card key={dia.fecha} className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line/70 bg-coal/50 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-lg bg-gold/10 text-gold">
                    <CalendarDays className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-cream">{formatDate(dia.fecha, true)}</p>
                    <p className="text-[10px] text-muted">{dia.total} citas</p>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-line/60">
                {dia.citas.map((cita) => (
                  <CitaAgendaRow
                    key={cita.id}
                    cita={cita}
                    busy={actionId === cita.id}
                    onConfirm={() => void cambiarEstado(cita, 'confirmada')}
                    onComplete={() => void completar(cita)}
                    onCancel={() => void cambiarEstado(cita, 'cancelada')}
                  />
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      <CitaFormModal
        open={puedeCrear && modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={() => void agenda.reload()}
      />
    </div>
  )
}

function CitaAgendaRow({
  cita,
  busy,
  onConfirm,
  onComplete,
  onCancel,
}: {
  cita: Cita
  busy: boolean
  onConfirm: () => void
  onComplete: () => void
  onCancel: () => void
}) {
  const info = estadoCitaInfo[cita.estado]
  const canConfirm = cita.estado === 'pendiente' || cita.estado === 'pendiente_verificacion'
  const canComplete = !['completada', 'cancelada', 'no_asistio'].includes(cita.estado)
  const canCancel = !['completada', 'cancelada', 'no_asistio'].includes(cita.estado)

  return (
    <div className="flex flex-col gap-3 px-4 py-4 transition hover:bg-white/2 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3 sm:w-32 sm:shrink-0">
        <div className="w-14">
          <p className="font-display text-2xl leading-none text-cream">
            {formatTime(cita.fecha_hora_inicio)}
          </p>
          <p className="mt-1 text-[10px] text-muted">{cita.servicio?.duracion_min ?? 0} min</p>
        </div>
        <div className="h-10 w-px bg-line/70" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-cream">
          {cita.cliente?.nombre ?? 'Cliente'}
        </p>
        <p className="truncate text-xs text-muted">
          {cita.servicio?.nombre ?? 'Servicio'} · {cita.empleado?.nombre ?? 'Barbero'}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <div className="text-right">
          <p className="text-sm font-bold text-cream">
            {formatCurrency(cita.servicio?.precio ?? 0)}
          </p>
          <Badge tone={info.tone} className="mt-1">
            {info.label}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          {canConfirm && (
            <ActionButton label="Confirmar" onClick={onConfirm} disabled={busy} tone="success">
              <Check className="size-3.5" />
            </ActionButton>
          )}
          {canComplete && (
            <ActionButton label="Completar" onClick={onComplete} disabled={busy} tone="gold">
              <CheckCheck className="size-3.5" />
            </ActionButton>
          )}
          {canCancel && (
            <ActionButton label="Cancelar" onClick={onCancel} disabled={busy} tone="danger">
              <X className="size-3.5" />
            </ActionButton>
          )}
          {busy && <Loader2 className="size-4 animate-spin text-gold" />}
        </div>
      </div>
    </div>
  )
}

function ActionButton({
  label,
  onClick,
  disabled,
  tone,
  children,
}: {
  label: string
  onClick: () => void
  disabled: boolean
  tone: 'success' | 'gold' | 'danger'
  children: ReactNode
}) {
  const tones = {
    success: 'hover:border-success/40 hover:bg-success/10 hover:text-success',
    gold: 'hover:border-gold/40 hover:bg-gold/10 hover:text-gold',
    danger: 'hover:border-danger/40 hover:bg-danger/10 hover:text-danger',
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={`grid size-8 place-items-center rounded-lg border border-line text-muted transition disabled:opacity-40 ${tones[tone]}`}
    >
      {children}
    </button>
  )
}
