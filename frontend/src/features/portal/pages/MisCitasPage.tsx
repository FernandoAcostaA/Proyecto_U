import {
  CalendarHeart,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock3,
  History,
  Loader2,
  Scissors,
  Star,
  UserRound,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { EmptyState } from '@/shared/components/EmptyState'
import { PageHeader } from '@/shared/components/PageHeader'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import { estadoCitaInfo } from '@/shared/lib/citaStatus'
import { formatCurrency, formatDate, formatTime } from '@/shared/lib/format'
import { AVISO_CANCELACION } from '@/shared/lib/politicas'
import { confirmarAccion, notificarExito } from '@/shared/lib/sweetAlert'
import { portalApi } from '@/features/portal/api'
import type { MiCita } from '@/features/portal/types'

export function MisCitasPage() {
  const [page, setPage] = useState(1)
  const [cancelling, setCancelling] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [now] = useState(() => Date.now())
  const citas = useApiData(() => portalApi.list(page), [page])
  const meta = citas.data?.meta
  const all = citas.data?.data ?? []
  const upcoming = all.filter(
    (cita) =>
      new Date(cita.fecha_hora_inicio).getTime() >= now &&
      !['cancelada', 'completada', 'no_asistio'].includes(cita.estado),
  )
  const history = all.filter((cita) => !upcoming.includes(cita))

  const cancelar = async (cita: MiCita) => {
    const confirmado = await confirmarAccion({
      title: '¿Cancelar esta cita?',
      text: 'Tu cita se marcará como cancelada. Ten en cuenta que solo se puede cancelar con al menos 2 horas de anticipación. Esta acción no se puede deshacer.',
      confirmButtonText: 'Sí, cancelar cita',
      cancelButtonText: 'Volver',
    })
    if (!confirmado) return

    setCancelling(cita.id)
    setError('')

    try {
      await portalApi.cancelar(cita.id)
      await citas.reload()
      notificarExito('Cita cancelada', 'Tu cita fue cancelada correctamente.')
    } catch (caught) {
      setError(getApiError(caught))
    } finally {
      setCancelling(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tu cuenta"
        title="Mis citas"
        description="Consulta tus próximas visitas, su estado y tu historial."
        actions={
          <Link to="/app/reservar">
            <Button size="sm" icon={<CalendarPlus className="size-3.5" />}>
              Nueva reserva
            </Button>
          </Link>
        }
      />

      {(error || citas.error) && (
        <Alert tone="error" onClose={() => setError('')}>
          {error || citas.error}
        </Alert>
      )}

      {upcoming.length > 0 && <Alert tone="info">{AVISO_CANCELACION}</Alert>}

      {citas.loading ? (
        <Spinner />
      ) : all.length === 0 ? (
        <EmptyState
          icon={<CalendarHeart className="size-5" />}
          title="Aún no tienes citas"
          description="Reserva tu primer turno y aparecerá aquí con toda la información."
          action={
            <Link to="/app/reservar">
              <Button size="sm" icon={<CalendarPlus className="size-3.5" />}>
                Reservar ahora
              </Button>
            </Link>
          }
        />
      ) : (
        <>
          {upcoming.length > 0 && (
            <section>
              <div className="mb-3 flex items-center gap-2">
                <CalendarHeart className="size-4 text-gold" />
                <h2 className="font-display text-2xl tracking-wide text-cream">Próximas</h2>
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                {upcoming.map((cita) => (
                  <CitaCard
                    key={cita.id}
                    cita={cita}
                    now={now}
                    cancelling={cancelling === cita.id}
                    onCancel={() => void cancelar(cita)}
                  />
                ))}
              </div>
            </section>
          )}

          {history.length > 0 && (
            <section>
              <div className="mb-3 flex items-center gap-2">
                <History className="size-4 text-muted" />
                <h2 className="font-display text-2xl tracking-wide text-cream">Historial</h2>
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                {history.map((cita) => (
                  <CitaCard
                    key={cita.id}
                    cita={cita}
                    now={now}
                    cancelling={cancelling === cita.id}
                    onCancel={() => void cancelar(cita)}
                  />
                ))}
              </div>
            </section>
          )}

          {meta && meta.last_page > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
                className="grid size-9 place-items-center rounded-lg border border-line text-muted transition hover:border-gold/40 hover:text-cream disabled:opacity-40"
                aria-label="Página anterior"
              >
                <ChevronLeft className="size-4" />
              </button>
              <span className="text-xs text-muted">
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
          )}
        </>
      )}
    </div>
  )
}

function CitaCard({
  cita,
  now,
  cancelling,
  onCancel,
}: {
  cita: MiCita
  now: number
  cancelling: boolean
  onCancel: () => void
}) {
  const info = estadoCitaInfo[cita.estado]
  const canCancel =
    ['pendiente', 'confirmada'].includes(cita.estado) &&
    new Date(cita.fecha_hora_inicio).getTime() > now
  const canRate =
    cita.estado === 'completada' && !cita.calificacion && Boolean(cita.calificacion_token)

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3 border-b border-line/70 bg-coal/50 px-4 py-3">
        <div className="grid size-10 place-items-center rounded-xl bg-gold/10 text-gold">
          <CalendarHeart className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-cream">{formatDate(cita.fecha_hora_inicio, true)}</p>
          <p className="text-xs text-muted">{formatTime(cita.fecha_hora_inicio)}</p>
        </div>
        <Badge tone={info.tone}>{info.label}</Badge>
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-display text-2xl leading-none tracking-wide text-cream">
              {cita.servicio?.nombre ?? 'Servicio'}
            </p>
            <p className="mt-1 text-xs text-muted">
              {cita.servicio?.duracion_min ?? 0} min ·{' '}
              {formatCurrency(cita.servicio?.precio ?? 0)}
            </p>
          </div>
          {canCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={cancelling}
              className="inline-flex items-center gap-1 rounded-lg border border-danger/25 bg-danger/5 px-2.5 py-1.5 text-[11px] font-bold text-danger transition hover:bg-danger/10 disabled:opacity-50"
            >
              {cancelling ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <X className="size-3.5" />
              )}
              Cancelar
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line/60 pt-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-muted">
            <UserRound className="size-3.5 text-gold/70" />
            {cita.empleado?.nombre ?? 'Por asignar'}
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted">
            <Scissors className="size-3.5 text-gold/70" />
            {cita.tipo_corte?.nombre ?? 'Estilo personalizado'}
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted">
            <Clock3 className="size-3.5 text-gold/70" />
            {formatTime(cita.fecha_hora_inicio)} - {formatTime(cita.fecha_hora_fin)}
          </span>
        </div>

        {canRate && (
          <Link to={`/calificacion/${cita.calificacion_token}`} className="mt-3 block">
            <Button variant="outline" size="sm" className="w-full" icon={<Star className="size-3.5" />}>
              Calificar esta cita
            </Button>
          </Link>
        )}
      </div>
    </Card>
  )
}

