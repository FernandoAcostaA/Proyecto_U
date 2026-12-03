import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/shared/components/Button'
import { cn } from '@/shared/lib/cn'
import { confirmarCerrarSesion, notificarExito } from '@/shared/lib/sweetAlert'
import { useAuth } from '@/features/auth/context/AuthContext'

export function LogoutButton({
  compact = false,
  className,
  onLoggedOut,
}: {
  compact?: boolean
  className?: string
  onLoggedOut?: () => void
}) {
  const { logout } = useAuth()
  const [loading, setLoading] = useState(false)

  const handleLogout = async () => {
    if (!(await confirmarCerrarSesion())) return

    setLoading(true)

    try {
      await logout()
      notificarExito('Sesión cerrada', 'Puedes seguir navegando como invitado.')
      onLoggedOut?.()
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      size="sm"
      variant="ghost"
      loading={loading}
      onClick={() => void handleLogout()}
      icon={<LogOut className="size-4" />}
      className={cn(compact && 'px-2.5', className)}
      title="Cerrar sesión"
      aria-label="Cerrar sesión"
    >
      {compact ? null : 'Salir'}
    </Button>
  )
}
