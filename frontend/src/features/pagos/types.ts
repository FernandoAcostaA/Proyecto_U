import type { Cita } from '@/shared/types'

export type MetodoPago = 'efectivo' | 'tarjeta' | 'transferencia' | 'qr' | 'otro'
export type EstadoPago = 'pendiente' | 'pagado' | 'reembolsado'

export interface PagoCita {
  id: number | null
  cliente: string | null
  empleado: string | null
  servicio: string | null
  fecha_hora_inicio: string | null
}

export interface Pago {
  id: number
  cita?: PagoCita
  monto: string | number
  metodo: MetodoPago
  estado: EstadoPago
  pagado_en: string | null
  created_at: string | null
}

export interface RegistrarPagoPayload {
  cita_id: number
  metodo: MetodoPago
  monto?: number
}

export type CitaPorCobrar = Cita
