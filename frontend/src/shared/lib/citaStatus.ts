import type { EstadoCita } from '@/shared/types'

export type BadgeTone = 'neutral' | 'gold' | 'success' | 'danger' | 'info' | 'warning'

export const estadoCitaInfo: Record<EstadoCita, { label: string; tone: BadgeTone }> = {
  pendiente: { label: 'Pendiente', tone: 'warning' },
  pendiente_verificacion: { label: 'Por verificar', tone: 'info' },
  confirmada: { label: 'Confirmada', tone: 'gold' },
  completada: { label: 'Completada', tone: 'success' },
  cancelada: { label: 'Cancelada', tone: 'danger' },
  no_asistio: { label: 'No asistió', tone: 'neutral' },
}
