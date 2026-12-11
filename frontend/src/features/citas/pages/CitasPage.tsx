import {
  CalendarPlus,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Loader2,
  RefreshCw,
  Search,
  Star,
  X,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { EmptyState } from '@/shared/components/EmptyState'
import { Input, Select } from '@/shared/components/Field'
import { PageHeader } from '@/shared/components/PageHeader'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import { estadoCitaInfo } from '@/shared/lib/citaStatus'
import { formatCurrency, formatDate, formatPhone, formatTime } from '@/shared/lib/format'
import { confirmarAccion, notificarExito } from '@/shared/lib/sweetAlert'
import type { Cita, EstadoCita } from '@/shared/types'
import { citasApi } from '@/features/citas/api'
import { CitaFormModal } from '@/features/citas/components/CitaFormModal'
import { CalificacionModal } from '@/features/calificaciones/components/CalificacionModal'
import { useAuth } from '@/features/auth/context/AuthContext'

export function CitasPage() {
  const { user } = useAuth()
  const puedeCrear = user?.rol === 'admin' || user?.rol === 'trabajador'
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [estado, setEstado] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [ratingCita, setRatingCita] = useState<Cita | null>(null)
  const [actionId, setActionId] = useState<number | null>(null)
  const [actionError, setActionError] = useState('')

  const citas = useApiData(() => citasApi.list(page), [page])
  const meta = citas.data?.meta

  const filtered = (citas.data?.data ?? []).filter((cita) => {
    const query = search.trim().toLowerCase()
    const matchesSearch =
      !query ||
      [cita.cliente?.nombre, cita.cliente?.telefono, cita.servicio?.nombre, cita.empleado?.nombre]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    const matchesEstado = !estado || cita.estado === estado
    return matchesSearch && matchesEstado
  })

  const runAction = async (
    cita: Cita,
    action: () => Promise<unknown>,
    successMessage?: string,
  ) => {
    setActionId(cita.id)
    setActionError('')

    try {
      await action()
      await citas.reload()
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
        eyebrow="Historial y operación"
        title="Citas"
        description={
          user?.rol === 'admin'
            ? 'Consultar, crear y actualizar el estado de las citas de la barbería.'
            : 'Consulta, crea y actualiza el estado de tus citas asignadas.'
        }
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void citas.reload()}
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

      {(actionError || citas.error) && (
        <Alert tone="error" onClose={() => setActionError('')}>
          {actionError || citas.error}
        </Alert>
      )}

      <Card className="p-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <Input
              placeholder="Buscar cliente, servicio o barbero..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            value={estado}
            onChange={(event) => setEstado(event.target.value)}
            className="sm:w-48"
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
      </Card>

      {citas.loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-5" />}
          title="Sin citas"
          description={
            search || estado
              ? 'No hay citas que coincidan con los filtros.'
              : 'Todavía no se registraron citas en el sistema.'
          }
          action={
            puedeCrear ? (
              <Button size="sm" variant="outline" onClick={() => setModalOpen(true)}>
                Crear cita
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line/70 bg-coal/60 text-[10px] tracking-[0.14em] text-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-bold">Cliente</th>
                  <th className="px-4 py-3 font-bold">Servicio</th>
                  <th className="px-4 py-3 font-bold">Fecha</th>
                  <th className="px-4 py-3 font-bold">Barbero</th>
                  <th className="px-4 py-3 font-bold">Estado</th>
                  <th className="px-4 py-3 text-right font-bold">Total</th>
                  <th className="px-4 py-3 text-right font-bold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {filtered.map((cita) => (
                  <tr key={cita.id} className="transition hover:bg-white/2">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-cream">{cita.cliente?.nombre ?? 'Cliente'}</p>
                      <p className="text-xs text-muted">
                        {formatPhone(cita.cliente?.telefono) || 'Sin teléfono'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-cream">{cita.servicio?.nombre ?? 'Servicio'}</p>
                      <p className="text-xs text-muted">{cita.servicio?.duracion_min ?? 0} min</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-cream">{formatDate(cita.fecha_hora_inicio)}</p>
                      <p className="text-xs text-muted">{formatTime(cita.fecha_hora_inicio)}</p>
                    </td>
                    <td className="px-4 py-3.5 text-cream">{cita.empleado?.nombre ?? '—'}</td>
                    <td className="px-4 py-3.5">
                      <Badge tone={estadoCitaInfo[cita.estado].tone}>
                        {estadoCitaInfo[cita.estado].label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-cream">
                      {formatCurrency(cita.servicio?.precio ?? 0)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end">
                        <CitaActions
                          cita={cita}
                          busy={actionId === cita.id}
                          onConfirm={() => void cambiarEstado(cita, 'confirmada')}
                          onComplete={() => void completar(cita)}
                          onCancel={() => void cambiarEstado(cita, 'cancelada')}
                          onRate={() => setRatingCita(cita)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="space-y-3 md:hidden">
            {filtered.map((cita) => (
              <Card key={cita.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-cream">{cita.cliente?.nombre ?? 'Cliente'}</p>
                    <p className="text-xs text-muted">
                      {formatDate(cita.fecha_hora_inicio)} · {formatTime(cita.fecha_hora_inicio)}
                    </p>
                  </div>
                  <Badge tone={estadoCitaInfo[cita.estado].tone}>
                    {estadoCitaInfo[cita.estado].label}
                  </Badge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line/60 pt-3 text-xs">
                  <div>
                    <p className="text-muted">Servicio</p>
                    <p className="font-semibold text-cream">{cita.servicio?.nombre ?? '—'}</p>
                  </div>
                  <div>
                    <p className="text-muted">Barbero</p>
                    <p className="font-semibold text-cream">{cita.empleado?.nombre ?? '—'}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-line/60 pt-3">
                  <p className="font-bold text-cream">
                    {formatCurrency(cita.servicio?.precio ?? 0)}
                  </p>
                  <CitaActions
                    cita={cita}
                    busy={actionId === cita.id}
                    onConfirm={() => void cambiarEstado(cita, 'confirmada')}
                    onComplete={() => void completar(cita)}
                    onCancel={() => void cambiarEstado(cita, 'cancelada')}
                    onRate={() => setRatingCita(cita)}
                  />
                </div>
              </Card>
            ))}
          </div>

          {meta && meta.last_page > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted">
                Mostrando {meta.from ?? 0}–{meta.to ?? 0} de {meta.total}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page <= 1}
                  className="grid size-9 place-items-center rounded-lg border border-line text-muted transition hover:border-gold/40 hover:text-cream disabled:opacity-40"
                  aria-label="Página anterior"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <span className="px-2 text-xs text-muted">
                  {page} / {meta.last_page}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.min(meta.last_page, current + 1))}
                  disabled={page >= meta.last_page}
                  className="grid size-9 place-items-center rounded-lg border border-line text-muted transition hover:border-gold/40 hover:text-cream disabled:opacity-40"
                  aria-label="Página siguiente"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <CitaFormModal
        open={puedeCrear && modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={() => {
          setPage(1)
          void citas.reload()
        }}
      />

      <CalificacionModal
        key={ratingCita?.id ?? 'sin-cita'}
        cita={ratingCita}
        open={Boolean(ratingCita)}
        onClose={() => setRatingCita(null)}
        onSaved={() => void citas.reload()}
      />
    </div>
  )
}

function CitaActions({
  cita,
  busy,
  onConfirm,
  onComplete,
  onCancel,
  onRate,
}: {
  cita: Cita
  busy: boolean
  onConfirm: () => void
  onComplete: () => void
  onCancel: () => void
  onRate: () => void
}) {
  const canConfirm = cita.estado === 'pendiente' || cita.estado === 'pendiente_verificacion'
  const canComplete = !['completada', 'cancelada', 'no_asistio'].includes(cita.estado)
  const canCancel = !['completada', 'cancelada', 'no_asistio'].includes(cita.estado)
  const canRate = cita.estado === 'completada' && !cita.calificacion

  if (busy) {
    return <Loader2 className="size-4 animate-spin text-gold" />
  }

  return (
    <div className="flex items-center gap-1.5">
      {canConfirm && (
        <IconAction label="Confirmar" tone="success" onClick={onConfirm}>
          <Check className="size-3.5" />
        </IconAction>
      )}
      {canComplete && (
        <IconAction label="Completar" tone="gold" onClick={onComplete}>
          <CheckCheck className="size-3.5" />
        </IconAction>
      )}
      {canRate && (
        <IconAction label="Calificar" tone="gold" onClick={onRate}>
          <Star className="size-3.5" />
        </IconAction>
      )}
      {canCancel && (
        <IconAction label="Cancelar" tone="danger" onClick={onCancel}>
          <X className="size-3.5" />
        </IconAction>
      )}
    </div>
  )
}

function IconAction({
  label,
  tone,
  onClick,
  children,
}: {
  label: string
  tone: 'success' | 'gold' | 'danger'
  onClick: () => void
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
      title={label}
      aria-label={label}
      className={`grid size-8 place-items-center rounded-lg border border-line text-muted transition ${tones[tone]}`}
    >
      {children}
    </button>
  )
}
