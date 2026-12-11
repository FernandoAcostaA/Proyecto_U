import type { Cita, Empleado, Servicio } from '@/shared/types'

export type OrigenCalificacion = 'panel' | 'cliente'

export interface Calificacion {
  id: number
  cita_id: number
  empleado_id: number
  servicio_id: number
  estrellas: number
  estrellas_barbero: number | null
  estrellas_atencion: number | null
  comentario: string | null
  origen: OrigenCalificacion
  empleado?: Empleado
  servicio?: Servicio
  cita?: Cita
  created_at: string | null
}

export interface CrearCalificacionPayload {
  estrellas: number
  estrellas_barbero: number
  estrellas_atencion: number
  comentario?: string
}

export interface CrearCalificacionPanelPayload extends CrearCalificacionPayload {
  cita_id: number
}

export interface CalificacionPublicaInfo {
  cita_id: number
  fecha_hora_inicio: string | null
  empleado: string | null
  servicio: string | null
  tipo_corte: string | null
  ya_calificada: boolean
  calificacion: Calificacion | null
}
