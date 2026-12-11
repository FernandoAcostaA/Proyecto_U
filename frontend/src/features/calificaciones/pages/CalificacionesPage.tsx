import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MessageSquareQuote,
  RefreshCw,
  Scissors,
  Star,
  UserRound,
} from 'lucide-react'
import { useState } from 'react'
import { Alert } from '@/shared/components/Alert'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { EmptyState } from '@/shared/components/EmptyState'
import { Select } from '@/shared/components/Field'
import { PageHeader } from '@/shared/components/PageHeader'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import { formatDate } from '@/shared/lib/format'
import { citasApi } from '@/features/citas/api'
import { calificacionesApi } from '@/features/calificaciones/api'
import { StarRating } from '@/features/calificaciones/components/StarRating'
import type { Calificacion } from '@/features/calificaciones/types'

export function CalificacionesPage() {
  const [page, setPage] = useState(1)
  const [empleadoId, setEmpleadoId] = useState('')

  const calificaciones = useApiData(
    () =>
      calificacionesApi.list({
        page,
        ...(empleadoId ? { empleado_id: Number(empleadoId) } : {}),
      }),
    [page, empleadoId],
  )
  const empleados = useApiData(() => citasApi.empleados(), [])
  const meta = calificaciones.data?.meta
  const items = calificaciones.data?.data ?? []

  const cambiarEmpleado = (value: string) => {
    setEmpleadoId(value)
    setPage(1)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Voz del cliente"
        title="Calificaciones"
        description="Opiniones sobre el servicio, el trabajo del barbero y la atención recibida."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void calificaciones.reload()}
              icon={<RefreshCw className="size-3.5" />}
            >
              Actualizar
            </Button>
            <Badge tone="gold">{meta?.total ?? items.length} registros</Badge>
          </>
        }
      />

      {calificaciones.error && <Alert tone="error">{calificaciones.error}</Alert>}

      <Card className="p-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
            Las calificaciones se registran desde una cita completada o desde el enlace público del
            cliente.
          </p>
          <Select
            value={empleadoId}
            onChange={(event) => cambiarEmpleado(event.target.value)}
            className="sm:w-56"
          >
            <option value="">Todos los barberos</option>
            {empleados.data?.map((empleado) => (
              <option key={empleado.id} value={empleado.id}>
                {empleado.nombre}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {calificaciones.loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Star className="size-5" />}
          title="Sin calificaciones"
          description="Cuando los clientes califiquen una cita completada aparecerán aquí."
        />
      ) : (
        <>
          <Card className="hidden overflow-hidden lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line/70 bg-coal/60 text-[10px] tracking-[0.14em] text-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-bold">Barbero</th>
                  <th className="px-4 py-3 font-bold">Servicio</th>
                  <th className="px-4 py-3 font-bold">General</th>
                  <th className="px-4 py-3 font-bold">Barbero</th>
                  <th className="px-4 py-3 font-bold">Atención</th>
                  <th className="px-4 py-3 font-bold">Comentario</th>
                  <th className="px-4 py-3 font-bold">Origen</th>
                  <th className="px-4 py-3 text-right font-bold">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {items.map((calificacion) => (
                  <tr key={calificacion.id} className="transition hover:bg-white/2">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="grid size-8 place-items-center rounded-lg bg-gold/10 text-gold">
                          <UserRound className="size-4" />
                        </span>
                        <span className="font-bold text-cream">
                          {calificacion.empleado?.nombre ?? 'Barbero'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-cream">
                        <Scissors className="size-3.5 text-gold/70" />
                        {calificacion.servicio?.nombre ?? 'Servicio'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <StarRating value={calificacion.estrellas} size="sm" />
                    </td>
                    <td className="px-4 py-3.5">
                      <StarRating value={calificacion.estrellas_barbero ?? 0} size="sm" />
                    </td>
                    <td className="px-4 py-3.5">
                      <StarRating value={calificacion.estrellas_atencion ?? 0} size="sm" />
                    </td>
                    <td className="max-w-xs px-4 py-3.5">
                      <p className="line-clamp-2 text-xs text-muted">
                        {calificacion.comentario ?? 'Sin comentario'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={calificacion.origen === 'cliente' ? 'info' : 'neutral'}>
                        {calificacion.origen === 'cliente' ? 'Cliente' : 'Panel'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs text-muted">
                      {calificacion.created_at
                        ? formatDate(calificacion.created_at)
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="grid gap-3 md:grid-cols-2 lg:hidden">
            {items.map((calificacion) => (
              <CalificacionCard key={calificacion.id} calificacion={calificacion} />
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
    </div>
  )
}

function CalificacionCard({ calificacion }: { calificacion: Calificacion }) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-bold text-cream">{calificacion.empleado?.nombre ?? 'Barbero'}</p>
          <p className="text-xs text-muted">{calificacion.servicio?.nombre ?? 'Servicio'}</p>
        </div>
        <Badge tone={calificacion.origen === 'cliente' ? 'info' : 'neutral'}>
          {calificacion.origen === 'cliente' ? 'Cliente' : 'Panel'}
        </Badge>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line/60 pt-3 text-[11px]">
        <RatingLine label="Servicio" value={calificacion.estrellas} />
        <RatingLine label="Barbero" value={calificacion.estrellas_barbero ?? 0} />
        <RatingLine label="Atención" value={calificacion.estrellas_atencion ?? 0} />
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-lg bg-ink/40 p-2.5 text-xs text-muted">
        <MessageSquareQuote className="mt-0.5 size-3.5 shrink-0 text-gold/70" />
        <span>{calificacion.comentario ?? 'Sin comentario'}</span>
      </div>

      {calificacion.created_at && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-[10px] text-muted/70">
          <CalendarDays className="size-3" />
          {formatDate(calificacion.created_at)}
        </p>
      )}
    </Card>
  )
}

function RatingLine({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-muted">{label}</p>
      <div className="mt-1 flex items-center gap-1">
        <Star className="size-3 fill-gold text-gold" />
        <span className="font-bold text-cream">{value}/5</span>
      </div>
    </div>
  )
}
