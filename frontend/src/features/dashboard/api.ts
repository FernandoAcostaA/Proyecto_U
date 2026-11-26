import { api } from '@/shared/api/client'
import type { DashboardData } from '@/features/dashboard/types'

export const dashboardApi = {
  get: async () => {
    const { data } = await api.get<DashboardData>('/reportes/dashboard')
    return data
  },
}
