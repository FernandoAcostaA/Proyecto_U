import { api } from '@/shared/api/client'
import type { Catalogo, Cita, Disponibilidad } from '@/shared/types'

export interface ReservaPayload {
  nombre: string
  telefono: string
  email?: string
  website?: string
  consentimiento: boolean
  empleado_id: number
  servicio_id: number
  tipo_corte_id?: number
  fecha_hora_inicio: string
}

export interface ReservaResponse {
  message: string
  aviso_cancelacion?: string
  data: Cita
}

export interface CuentaReservaInfo {
  email: string | null
  nombre: string | null
  puede_crear: boolean
  motivo: 'sin_email' | 'ya_tiene_cuenta' | 'ya_existe' | null
}

export interface CrearCuentaReservaPayload {
  password: string
  password_confirmation: string
}

export interface CrearCuentaReservaResponse {
  message: string
  data: {
    email: string
  }
}

export const catalogoApi = {
  getCatalogo: async () => {
    const { data } = await api.get<Catalogo>('/publico/catalogo')
    return data
  },
  getDisponibilidad: async (servicioId: number, fecha: string) => {
    const { data } = await api.get<Disponibilidad>('/publico/disponibilidad', {
      params: { servicio_id: servicioId, fecha },
    })
    return data
  },
  crearReserva: async (payload: ReservaPayload) => {
    const { data } = await api.post<ReservaResponse>('/publico/citas', payload)
    return data
  },
  getCuentaReserva: async (token: string) => {
    const { data } = await api.get<{ data: CuentaReservaInfo }>(
      `/publico/citas/cuenta/${encodeURIComponent(token)}`,
    )
    return data.data
  },
  crearCuentaReserva: async (token: string, payload: CrearCuentaReservaPayload) => {
    const { data } = await api.post<CrearCuentaReservaResponse>(
      `/publico/citas/cuenta/${encodeURIComponent(token)}`,
      payload,
    )
    return data
  },
}
