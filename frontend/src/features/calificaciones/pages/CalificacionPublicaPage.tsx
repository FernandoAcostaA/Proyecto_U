import { CalendarCheck, CircleCheckBig, Scissors, Star, UserRound } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { EmptyState } from '@/shared/components/EmptyState'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import { formatDate, formatTime } from '@/shared/lib/format'
import { calificacionesApi } from '@/features/calificaciones/api'
import { CalificacionForm } from '@/features/calificaciones/components/CalificacionForm'
import { StarRating } from '@/features/calificaciones/components/StarRating'
import type {
  Calificacion,
  CrearCalificacionPayload,
} from '@/features/calificaciones/types'

export function CalificacionPublicaPage() {
  const { token = '' } = useParams<{ token: string }>()
  const info = useApiData(() => calificacionesApi.publicaInfo(token), [token], Boolean(token))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [enviada, setEnviada] = useState<Calificacion | null>(null)

  const submit = async (payload: CrearCalificacionPayload) => {
    setSaving(true)
    setError('')

    try {
      const calificacion = await calificacionesApi.publicaCreate(token, payload)
      setEnviada(calificacion)
    } catch (caught) {
      setError(getApiError(caught))
    } finally {
      setSaving(false)
    }
  }

  if (!token) {
    return (
      <section className="mx-auto w-full max-w-2xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<Star className="size-5" />}
          title="Enlace no válido"
          description="El enlace de calificación está incompleto."
          action={
            <Link to="/">
              <Button variant="outline">Volver al inicio</Button>
            </Link>
          }
        />
      </section>
    )
  }

  if (info.loading) {
    return (
      <section className="mx-auto w-full max-w-2xl px-4 py-16 sm:px-6">
        <Card className="p-8">
          <Spinner />
        </Card>
      </section>
    )
  }

  if (info.error || !info.data) {
    return (
      <section className="mx-auto w-full max-w-2xl px-4 py-16 sm:px-6">
        <Card className="p-6">
          <Alert tone="error">{info.error || 'No pudimos cargar la cita.'}</Alert>
          <div className="mt-4">
            <Link to="/">
              <Button variant="outline">Volver al inicio</Button>
            </Link>
          </div>
        </Card>
      </section>
    )
  }

  const cita = info.data
  const calificacion = enviada ?? cita.calificacion
  const yaCalificada = Boolean(enviada) || cita.ya_calificada

  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-14 sm:px-6 sm:py-20">
      <Card className="overflow-hidden">
        <div className="border-b border-line/60 bg-coal/50 px-5 py-7 text-center sm:px-8">
          <div className="mx-auto grid size-16 place-items-center rounded-2xl border border-gold/25 bg-gold/10 text-gold">
            {yaCalificada ? <CircleCheckBig className="size-8" /> : <Star className="size-8" />}
          </div>
          <Badge tone={yaCalificada ? 'success' : 'gold'} className="mt-4">
            {yaCalificada ? 'Calificación registrada' : 'Tu opinión nos ayuda'}
          </Badge>
          <h1 className="mt-3 font-display text-4xl leading-none tracking-wide text-cream sm:text-5xl">
            {yaCalificada ? '¡Gracias por calificar!' : '¿Cómo fue tu experiencia?'}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
            {yaCalificada
              ? 'Tu valoración quedó guardada. Gracias por ayudar a mejorar el servicio.'
              : 'Valora el servicio, el trabajo del barbero y la atención recibida.'}
          </p>
        </div>

        <div className="border-b border-line/60 px-5 py-5 sm:px-8">
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <InfoLine
              icon={<UserRound className="size-4" />}
              label="Barbero"
              value={cita.empleado ?? 'Por asignar'}
            />
            <InfoLine
              icon={<Scissors className="size-4" />}
              label="Servicio"
              value={cita.servicio ?? 'Servicio'}
            />
            <InfoLine
              icon={<CalendarCheck className="size-4" />}
              label="Fecha"
              value={
                cita.fecha_hora_inicio
                  ? `${formatDate(cita.fecha_hora_inicio, true)} · ${formatTime(cita.fecha_hora_inicio)}`
                  : 'Sin fecha'
              }
            />
            <InfoLine
              icon={<Star className="size-4" />}
              label="Estilo"
              value={cita.tipo_corte ?? 'Personalizado'}
            />
          </div>
        </div>

        <div className="px-5 py-6 sm:px-8">
          {yaCalificada && calificacion ? (
            <ResumenCalificacion calificacion={calificacion} />
          ) : (
            <>
              {error && (
                <Alert tone="error" className="mb-4" onClose={() => setError('')}>
                  {error}
                </Alert>
              )}
              <CalificacionForm
                loading={saving}
                onSubmit={submit}
                submitLabel="Enviar mi calificación"
              />
            </>
          )}
        </div>
      </Card>
    </section>
  )
}

function InfoLine({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: string
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg bg-ink/35 px-3 py-2.5">
      <span className="text-gold/80">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-bold tracking-wide text-muted uppercase">{label}</p>
        <p className="truncate font-semibold text-cream">{value}</p>
      </div>
    </div>
  )
}

function ResumenCalificacion({ calificacion }: { calificacion: Calificacion }) {
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-line/70 bg-ink/40 p-4">
        <RatingLine label="Servicio" value={calificacion.estrellas} />
        <RatingLine label="Barbero" value={calificacion.estrellas_barbero ?? 0} />
        <RatingLine label="Atención" value={calificacion.estrellas_atencion ?? 0} />
      </div>
      {calificacion.comentario && (
        <div className="rounded-xl border border-line/70 bg-coal/50 p-4 text-sm text-muted">
          “{calificacion.comentario}”
        </div>
      )}
      <Link to="/" className="block pt-1">
        <Button variant="outline" className="w-full">
          Volver al inicio
        </Button>
      </Link>
    </div>
  )
}

function RatingLine({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between border-b border-line/50 py-2 last:border-0">
      <span className="text-sm text-muted">{label}</span>
      <div className="flex items-center gap-2">
        <StarRating value={value} size="sm" />
        <span className="text-xs font-bold text-cream">{value}/5</span>
      </div>
    </div>
  )
}
