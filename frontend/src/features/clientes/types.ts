import type { Cliente, Paginated } from '@/shared/types'

export type ClientesPage = Paginated<Cliente>

export interface ClientePayload {
  nombre: string
  telefono?: string | null
  email?: string
  consentimiento?: boolean
}
