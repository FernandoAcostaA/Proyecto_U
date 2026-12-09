import { api } from '@/shared/api/client'
import type {
  ForgotPasswordPayload,
  LoginPayload,
  LoginResponse,
  MeResponse,
  RegisterPayload,
  RegisterResponse,
  ResetPasswordPayload,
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
  forgotPassword: async (payload: ForgotPasswordPayload) => {
    const { data } = await api.post<{ message: string }>('/auth/forgot-password', payload)
    return data
  },
  resetPassword: async (payload: ResetPasswordPayload) => {
    const { data } = await api.post<{ message: string }>('/auth/reset-password', payload)
    return data
  },
  resendVerification: async () => {
    const { data } = await api.post<{ message: string }>('/auth/email/verification-notification')
    return data
  },
}
