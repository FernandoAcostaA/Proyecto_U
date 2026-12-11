import type { MetodoPago } from '@/features/pagos/types'

export interface CajaPorMetodo {
  metodo: MetodoPago
  cantidad: number
  total: number
}

export interface CajaPorEmpleado {
  empleado_id: number
  empleado: string
  cantidad_citas: number
  monto_total: number
  monto_barberia: number
  total_generado: number
  pendiente: number
  pagado: number
}

export interface CajaResumen {
  fecha: string
  cantidad_pagos: number
  cantidad_citas: number
  total_cobrado: number
  total_comisiones: number
  total_barberia: number
  total_pendiente_comisiones: number
  por_metodo: CajaPorMetodo[]
  por_empleado: CajaPorEmpleado[]
}

export interface CierreCaja {
  id: number
  fecha: string | null
  cantidad_pagos: number
  cantidad_citas: number
  total_cobrado: string | number
  total_comisiones: string | number
  total_barberia: string | number
  total_pendiente_comisiones: string | number
  detalle: {
    por_metodo?: CajaPorMetodo[]
    por_empleado?: CajaPorEmpleado[]
  } | null
  notas: string | null
  cerrado_por?: { id: number; email: string } | null
  created_at: string | null
}

export interface CerrarCajaPayload {
  fecha: string
  notas?: string
}
