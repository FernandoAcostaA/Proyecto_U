import { api } from '@/shared/api/client'
import type { Catalogo, Cita, Disponibilidad } from '@/shared/types'

export interface ReservaPayload {
  nombre: string
  telefono: string
  email?: string
  consentimiento: boolean
  empleado_id: number
  servicio_id: number
  tipo_corte_id?: number
  fecha_hora_inicio: string
}

export interface ReservaResponse {
  message: string
  data: Cita
  verificacion: {
    token: string
    url: string
    expira_en: string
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
}
