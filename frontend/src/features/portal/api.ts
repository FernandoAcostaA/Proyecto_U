import { api } from '@/shared/api/client'
import type { Paginated } from '@/shared/types'
import type {
  CrearMiCitaPayload,
  CrearMiCitaResponse,
  MiCita,
} from '@/features/portal/types'

export const portalApi = {
  list: async (page = 1) => {
    const { data } = await api.get<Paginated<MiCita>>('/mis-citas', { params: { page } })
    return data
  },
  crearReserva: async (payload: CrearMiCitaPayload) => {
    const { data } = await api.post<CrearMiCitaResponse>('/mis-citas', payload)
    return data
  },
  cancelar: async (id: number) => {
    const { data } = await api.post<{ data: MiCita }>(`/mis-citas/${id}/cancelar`)
    return data.data
  },
}
