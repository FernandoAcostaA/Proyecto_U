import { Navigate } from 'react-router-dom'
import { roleHome } from '@/shared/lib/roles'
import { useAuth } from '@/features/auth/context/AuthContext'

export function HomeRedirect() {
  const { user } = useAuth()
  return <Navigate to={roleHome(user?.rol)} replace />
}
