import { api } from '@/shared/api/client'
import type { Cita, Empleado, EstadoCita, Paginated } from '@/shared/types'
import type { CreateCitaPayload } from '@/features/citas/types'

export const citasApi = {
  list: async (page = 1) => {
    const { data } = await api.get<Paginated<Cita>>('/citas', { params: { page } })
    return data
  },
  create: async (payload: CreateCitaPayload) => {
    const { data } = await api.post<{ data: Cita }>('/citas', payload)
    return data.data
  },
  cambiarEstado: async (id: number, estado: EstadoCita) => {
    const { data } = await api.patch<{ data: Cita }>(`/citas/${id}/estado`, { estado })
    return data.data
  },
  completar: async (id: number) => {
    const { data } = await api.post<{ data: Cita }>(`/citas/${id}/completar`)
    return data.data
  },
  empleados: async () => {
    const { data } = await api.get<Paginated<Empleado>>('/empleados')
    return data.data
  },
}
