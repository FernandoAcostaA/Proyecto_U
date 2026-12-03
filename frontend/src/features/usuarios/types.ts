import type { Rol } from '@/shared/types'

export interface RolOpcion {
  id: number
  nombre: Rol
  descripcion: string | null
}

export interface EmpleadoOpcion {
  id: number
  nombre: string
  usuario_id: number | null
  activo: boolean
}

export interface ClienteOpcion {
  id: number
  nombre: string
  email: string | null
  usuario_id: number | null
}

export interface UsuarioOpciones {
  roles: RolOpcion[]
  empleados: EmpleadoOpcion[]
  clientes: ClienteOpcion[]
}

export interface UsuarioPayload {
  email: string
  rol_id: number
  password?: string
  password_confirmation?: string
  empleado_id?: number
  cliente_id?: number
}
