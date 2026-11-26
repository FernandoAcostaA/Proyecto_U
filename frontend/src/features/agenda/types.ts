import type { Cita } from '@/shared/types'

export interface AgendaDay {
  fecha: string
  total: number
  citas: Cita[]
}

export interface AgendaResponse {
  desde: string
  hasta: string
  empleado_id: number | null
  total: number
  dias: AgendaDay[]
  por_empleado: Array<{
    empleado: { id: number | null; nombre: string | null }
    total: number
  }>
}

export interface AgendaParams {
  fecha?: string
  desde?: string
  hasta?: string
  empleado_id?: number
  estado?: string
}
