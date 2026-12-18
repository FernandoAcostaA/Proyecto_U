import { api } from '@/shared/api/client'
import type { Paginated, Servicio } from '@/shared/types'
import type { AjustesComision, ServicioPayload } from '@/features/servicios/types'

export const serviciosApi = {
  list: async (perPage = 100) => {
    const { data } = await api.get<Paginated<Servicio>>('/servicios', {
      params: { per_page: perPage },
    })
    return data.data
  },
  create: async (payload: ServicioPayload) => {
    const { data } = await api.post<{ data: Servicio }>('/servicios', payload)
    return data.data
  },
  update: async (id: number, payload: Partial<ServicioPayload>) => {
    const { data } = await api.patch<{ data: Servicio }>(`/servicios/${id}`, payload)
    return data.data
  },
  remove: async (id: number) => {
    const { data } = await api.delete<{ message: string }>(`/servicios/${id}`)
    return data
  },
  getAjustes: async () => {
    const { data } = await api.get<{ data: AjustesComision }>('/ajustes')
    return data.data
  },
  guardarAjustes: async (comisionBarbero: number) => {
    const { data } = await api.put<{ message: string; data: AjustesComision }>('/ajustes', {
      comision_barbero_porcentaje: comisionBarbero,
    })
    return data.data
  },
}
