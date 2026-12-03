import { api } from '@/shared/api/client'
import type { Empleado, Paginated } from '@/shared/types'

export interface EmpleadoPayload {
  nombre: string
  telefono?: string | null
  comision_base?: number | null
  fecha_ingreso: string
  activo?: boolean
  servicios?: number[]
}

export const empleadosApi = {
  list: async (params?: { activo?: boolean }) => {
    const { data } = await api.get<Paginated<Empleado>>('/empleados', { params })
    return data.data
  },
  create: async (payload: EmpleadoPayload) => {
    const { data } = await api.post<{ data: Empleado }>('/empleados', payload)
    return data.data
  },
  update: async (id: number, payload: Partial<EmpleadoPayload>) => {
    const { data } = await api.patch<{ data: Empleado }>(`/empleados/${id}`, payload)
    return data.data
  },
  uploadFoto: async (id: number, foto: File) => {
    const form = new FormData()
    form.append('foto', foto)
    const { data } = await api.post<{ data: Empleado }>(`/empleados/${id}/foto`, form)
    return data.data
  },
  deleteFoto: async (id: number) => {
    const { data } = await api.delete<{ data: Empleado }>(`/empleados/${id}/foto`)
    return data.data
  },
  miPerfil: async () => {
    const { data } = await api.get<{ data: Empleado }>('/mi-perfil')
    return data.data
  },
  updateMiPerfil: async (payload: { nombre: string; telefono?: string | null }) => {
    const { data } = await api.patch<{ data: Empleado }>('/mi-perfil', payload)
    return data.data
  },
  uploadMiFoto: async (foto: File) => {
    const form = new FormData()
    form.append('foto', foto)
    const { data } = await api.post<{ data: Empleado }>('/mi-perfil/foto', form)
    return data.data
  },
  deleteMiFoto: async () => {
    const { data } = await api.delete<{ data: Empleado }>('/mi-perfil/foto')
    return data.data
  },
}
