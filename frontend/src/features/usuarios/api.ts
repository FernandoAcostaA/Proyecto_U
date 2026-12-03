import { api } from '@/shared/api/client'
import type { Paginated, Usuario } from '@/shared/types'
import type { UsuarioOpciones, UsuarioPayload } from '@/features/usuarios/types'

export const usuariosApi = {
  list: async (params?: { page?: number; search?: string; rol?: string }) => {
    const { data } = await api.get<Paginated<Usuario>>('/usuarios', { params })
    return data
  },
  opciones: async () => {
    const { data } = await api.get<UsuarioOpciones>('/usuarios/opciones')
    return data
  },
  create: async (payload: UsuarioPayload) => {
    const { data } = await api.post<{ data: Usuario }>('/usuarios', payload)
    return data.data
  },
  update: async (id: number, payload: Partial<UsuarioPayload>) => {
    const { data } = await api.patch<{ data: Usuario }>(`/usuarios/${id}`, payload)
    return data.data
  },
  remove: async (id: number) => {
    await api.delete(`/usuarios/${id}`)
  },
}
