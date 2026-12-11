import { api } from '@/shared/api/client'
import type { Paginated } from '@/shared/types'
import type {
  Calificacion,
  CalificacionPublicaInfo,
  CrearCalificacionPanelPayload,
  CrearCalificacionPayload,
} from '@/features/calificaciones/types'

export interface ListarCalificacionesParams {
  page?: number
  empleado_id?: number
  servicio_id?: number
}

export const calificacionesApi = {
  list: async (params: ListarCalificacionesParams = {}) => {
    const { data } = await api.get<Paginated<Calificacion>>('/calificaciones', { params })
    return data
  },
  create: async (payload: CrearCalificacionPanelPayload) => {
    const { data } = await api.post<{ data: Calificacion }>('/calificaciones', payload)
    return data.data
  },
  publicaInfo: async (token: string) => {
    const { data } = await api.get<CalificacionPublicaInfo>(
      `/calificaciones/publica/${encodeURIComponent(token)}`,
    )
    return data
  },
  publicaCreate: async (token: string, payload: CrearCalificacionPayload) => {
    const { data } = await api.post<{ data: Calificacion }>(
      `/calificaciones/publica/${encodeURIComponent(token)}`,
      payload,
    )
    return data.data
  },
}
