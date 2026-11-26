import { api } from '@/shared/api/client'
import type {
  LoginPayload,
  LoginResponse,
  MeResponse,
  RegisterPayload,
  RegisterResponse,
} from '@/features/auth/types'

export const authApi = {
  login: async (payload: LoginPayload) => {
    const { data } = await api.post<LoginResponse>('/auth/login', payload)
    return data
  },
  register: async (payload: RegisterPayload) => {
    const { data } = await api.post<RegisterResponse>('/auth/register', payload)
    return data
  },
  me: async () => {
    const { data } = await api.get<MeResponse>('/me')
    return data
  },
  logout: async () => {
    await api.post('/auth/logout')
  },
}
