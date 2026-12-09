import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/features/auth/context/AuthContext'

export function RequireVerified({ children }: { children: ReactNode }) {
  const { user } = useAuth()

  if (user?.rol === 'cliente' && !user.email_verified) {
    return <Navigate to="/verificar-email" replace />
  }

  return <>{children}</>
}
