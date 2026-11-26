import type { Cliente, Usuario } from '@/shared/types'

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  nombre: string
  telefono: string
  email: string
  password: string
  password_confirmation: string
  consentimiento: boolean
}

export interface LoginResponse {
  message: string
  token: string
  usuario: Usuario
}

export interface RegisterResponse extends LoginResponse {
  cliente: Cliente
}

export interface MeResponse {
  usuario: Usuario
}
