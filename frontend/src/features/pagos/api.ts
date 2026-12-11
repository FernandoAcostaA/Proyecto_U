import { api } from '@/shared/api/client'
import type { Paginated } from '@/shared/types'
import type {
  CitaPorCobrar,
  EstadoPago,
  MetodoPago,
  Pago,
  RegistrarPagoPayload,
} from '@/features/pagos/types'

export interface ListarPagosParams {
  page?: number
  fecha?: string
  estado?: EstadoPago
}

export const pagosApi = {
  list: async (params: ListarPagosParams = {}) => {
    const { data } = await api.get<Paginated<Pago>>('/pagos', { params })
    return data
  },
  citasPorCobrar: async () => {
    const { data } = await api.get<{ data: CitaPorCobrar[] }>('/pagos/citas-por-cobrar')
    return data.data
  },
  create: async (payload: RegistrarPagoPayload) => {
    const { data } = await api.post<{ data: Pago }>('/pagos', payload)
    return data.data
  },
  cambiarEstado: async (id: number, estado: EstadoPago, metodo?: MetodoPago) => {
    const { data } = await api.patch<{ data: Pago }>(`/pagos/${id}/estado`, { estado, metodo })
    return data.data
  },
}
