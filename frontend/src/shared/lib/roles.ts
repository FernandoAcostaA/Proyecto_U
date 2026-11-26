import type { Rol } from '@/shared/types'

export const roleHome = (rol?: Rol | null) => {
  if (rol === 'admin') return '/app/dashboard'
  if (rol === 'trabajador') return '/app/agenda'
  if (rol === 'cliente') return '/app/mis-citas'
  return '/login'
}

export const roleLabel = (rol?: Rol | null) => {
  if (rol === 'admin') return 'Administrador'
  if (rol === 'trabajador') return 'Barbero'
  if (rol === 'cliente') return 'Cliente'
  return 'Invitado'
}
