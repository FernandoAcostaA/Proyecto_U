import { api } from '@/shared/api/client'
import type { Paginated, Promocion } from '@/shared/types'

export interface PromocionPayload {
  nombre: string
  servicio_id?: number | null
  fecha_inicio: string
  fecha_fin: string
  porcentaje_descuento: number
  activo?: boolean
}

export const promocionesApi = {
  list: async () => {
    const { data } = await api.get<Paginated<Promocion>>('/promociones', {
      params: { per_page: 100 },
    })
    return data.data
  },
  create: async (payload: PromocionPayload) => {
    const { data } = await api.post<{ data: Promocion }>('/promociones', payload)
    return data.data
  },
  update: async (id: number, payload: Partial<PromocionPayload>) => {
    const { data } = await api.patch<{ data: Promocion }>(`/promociones/${id}`, payload)
    return data.data
  },
  remove: async (id: number) => {
    const { data } = await api.delete<{ message: string }>(`/promociones/${id}`)
    return data
  },
}
