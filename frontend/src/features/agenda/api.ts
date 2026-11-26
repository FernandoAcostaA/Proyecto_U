import { api } from '@/shared/api/client'
import type { AgendaParams, AgendaResponse } from '@/features/agenda/types'

export const agendaApi = {
  get: async (params: AgendaParams) => {
    const { data } = await api.get<AgendaResponse>('/agenda', { params })
    return data
  },
}
