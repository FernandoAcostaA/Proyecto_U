import { Star } from 'lucide-react'
import { useState } from 'react'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Modal } from '@/shared/components/Modal'
import { notificarExito } from '@/shared/lib/sweetAlert'
import { formatDate, formatTime } from '@/shared/lib/format'
import type { Cita } from '@/shared/types'
import { calificacionesApi } from '@/features/calificaciones/api'
import { CalificacionForm } from '@/features/calificaciones/components/CalificacionForm'
import type { CrearCalificacionPayload } from '@/features/calificaciones/types'

export function CalificacionModal({
  cita,
  open,
  onClose,
  onSaved,
}: {
  cita: Cita | null
  open: boolean
  onClose: () => void
  onSaved: () => void
}) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  if (!cita) return null

  const submit = async (payload: CrearCalificacionPayload) => {
    setSaving(true)
    setError('')

    try {
      await calificacionesApi.create({ cita_id: cita.id, ...payload })
      notificarExito('Calificación registrada')
      onSaved()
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
      title="Calificar cita"
      description="Valora el servicio, el trabajo del barbero y su atención."
    >
      <div className="mb-5 rounded-xl border border-line/70 bg-coal/60 p-4">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gold/10 text-gold">
            <Star className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-cream">{cita.cliente?.nombre ?? 'Cliente'}</p>
            <p className="text-xs text-muted">
              {cita.servicio?.nombre ?? 'Servicio'} · {cita.empleado?.nombre ?? 'Barbero'}
            </p>
            <p className="mt-1 text-xs text-muted">
              {formatDate(cita.fecha_hora_inicio, true)} · {formatTime(cita.fecha_hora_inicio)}
            </p>
          </div>
        </div>
      </div>

      {error && <Alert tone="error" className="mb-4">{error}</Alert>}

      <CalificacionForm loading={saving} onSubmit={submit} />
    </Modal>
  )
}
