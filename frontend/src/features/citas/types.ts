import type { Cita, Empleado, Paginated } from '@/shared/types'

export type CitasPage = Paginated<Cita>

export interface CreateCitaPayload {
  cliente_id: number
  empleado_id: number
  servicio_id: number
  tipo_corte_id?: number
  fecha_hora_inicio: string
}

export interface EmpleadosPage extends Paginated<Empleado> {}
