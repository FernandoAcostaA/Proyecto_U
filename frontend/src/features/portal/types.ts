import type { Empleado, EstadoCita, Servicio, TipoCorte } from '@/shared/types'

export interface MiCita {
  id: number
  empleado?: Empleado
  servicio?: Servicio
  tipo_corte?: TipoCorte | null
  fecha_hora_inicio: string
  fecha_hora_fin: string
  estado: EstadoCita
  calificacion?: Record<string, unknown> | null
  calificacion_token?: string | null
  enlace_calificacion?: string | null
}

export interface CrearMiCitaPayload {
  empleado_id: number
  servicio_id: number
  tipo_corte_id?: number
  fecha_hora_inicio: string
  consentimiento: boolean
}

export interface CrearMiCitaResponse {
  message: string
  aviso_cancelacion?: string
  data: MiCita
}
