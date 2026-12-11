import { api } from '@/shared/api/client'
import type { Paginated } from '@/shared/types'
import type { CajaResumen, CerrarCajaPayload, CierreCaja } from '@/features/caja/types'

export const cajaApi = {
  resumen: async (fecha: string) => {
    const { data } = await api.get<CajaResumen>('/caja/resumen', { params: { fecha } })
    return data
  },
  cerrar: async (payload: CerrarCajaPayload) => {
    const { data } = await api.post<{ data: CierreCaja }>('/caja/cierres', payload)
    return data.data
  },
  cierres: async (page = 1) => {
    const { data } = await api.get<Paginated<CierreCaja>>('/caja/cierres', { params: { page } })
    return data
  },
}
