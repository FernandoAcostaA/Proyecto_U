import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { roleHome } from '@/shared/lib/roles'
import type { Rol } from '@/shared/types'
import { useAuth } from '@/features/auth/context/AuthContext'

export function RequireRole({
  roles,
  children,
}: {
  roles: Rol[]
  children: ReactNode
}) {
  const { user } = useAuth()

  if (!user || !roles.includes(user.rol)) {
    return <Navigate to={roleHome(user?.rol)} replace />
  }

  return <>{children}</>
}
