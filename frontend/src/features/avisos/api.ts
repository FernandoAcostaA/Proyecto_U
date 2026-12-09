import { api } from '@/shared/api/client'
import type {
  AvisoAccionResponse,
  AvisosNoLeidosResponse,
  AvisosResponse,
} from '@/features/avisos/types'

export const avisosApi = {
  list: async () => {
    const { data } = await api.get<AvisosResponse>('/avisos')
    return data
  },
  noLeidos: async () => {
    const { data } = await api.get<AvisosNoLeidosResponse>('/avisos/no-leidos')
    return data
  },
  marcarLeida: async (id: string) => {
    const { data } = await api.patch<AvisoAccionResponse>(`/avisos/${id}/leer`)
    return data
  },
  marcarTodas: async () => {
    const { data } = await api.patch<AvisoAccionResponse>('/avisos/leer-todas')
    return data
  },
}
