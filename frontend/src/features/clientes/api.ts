import { api } from '@/shared/api/client'
import type { Cliente, Paginated } from '@/shared/types'
import type { ClientePayload } from '@/features/clientes/types'

export const clientesApi = {
  list: async (page = 1) => {
    const { data } = await api.get<Paginated<Cliente>>('/clientes', { params: { page } })
    return data
  },
  opciones: async () => {
    const { data } = await api.get<{ data: Array<Pick<Cliente, 'id' | 'nombre' | 'telefono'>> }>(
      '/clientes/opciones',
    )
    return data.data
  },
  create: async (payload: ClientePayload) => {
    const { data } = await api.post<{ data: Cliente }>('/clientes', payload)
    return data.data
  },
  update: async (id: number, payload: ClientePayload) => {
    const { data } = await api.patch<{ data: Cliente }>(`/clientes/${id}`, payload)
    return data.data
  },
}
