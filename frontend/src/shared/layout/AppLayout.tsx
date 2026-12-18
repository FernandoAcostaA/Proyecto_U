import {
  CalendarDays,
  CalendarHeart,
  CalendarPlus,
  ClipboardList,
  Globe2,
  LayoutDashboard,
  LogOut,
  Menu,
  Scissors,
  ShieldCheck,
  Star,
  Tag,
  UserCog,
  UserRound,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Avatar } from '@/shared/components/Avatar'
import { Brand } from '@/shared/components/Brand'
import { cn } from '@/shared/lib/cn'
import { roleLabel } from '@/shared/lib/roles'
import { confirmarCerrarSesion, notificarExito } from '@/shared/lib/sweetAlert'
import type { Rol } from '@/shared/types'
import { AvisosBell } from '@/features/avisos/components/AvisosBell'
import { useAuth } from '@/features/auth/context/AuthContext'

interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
}

const navigation: Record<Rol, NavItem[]> = {
  admin: [
    { label: 'Panel', to: '/app/dashboard', icon: LayoutDashboard, end: true },
    { label: 'Agenda', to: '/app/agenda', icon: CalendarDays },
    { label: 'Citas', to: '/app/citas', icon: ClipboardList },
    { label: 'Calificaciones', to: '/app/calificaciones', icon: Star },
    { label: 'Caja', to: '/app/caja', icon: Wallet },
    { label: 'Clientes', to: '/app/clientes', icon: Users },
    { label: 'Empleados', to: '/app/empleados', icon: UserCog },
    { label: 'Servicios', to: '/app/servicios', icon: Scissors },
    { label: 'Promociones', to: '/app/promociones', icon: Tag },
    { label: 'Usuarios', to: '/app/usuarios', icon: ShieldCheck },
  ],
  trabajador: [
    { label: 'Agenda', to: '/app/agenda', icon: CalendarDays },
    { label: 'Citas', to: '/app/citas', icon: ClipboardList },
    { label: 'Calificaciones', to: '/app/calificaciones', icon: Star },
    { label: 'Mi perfil', to: '/app/perfil', icon: UserRound },
  ],
  cliente: [
    { label: 'Mis citas', to: '/app/mis-citas', icon: CalendarHeart, end: true },
    { label: 'Nueva cita', to: '/app/reservar', icon: CalendarPlus },
  ],
}

export function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  if (!user) return null

  const items = navigation[user.rol] ?? []
  const esStaff = user.rol === 'admin' || user.rol === 'trabajador'
  const displayName =
    user.empleado?.nombre ?? user.cliente?.nombre ?? user.email.split('@')[0]

  const handleLogout = async () => {
    if (!(await confirmarCerrarSesion())) return
    await logout()
    notificarExito('Sesión cerrada')
    navigate('/login', { replace: true })
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-20 shrink-0 items-center justify-between border-b border-line/70 px-5">
        <Brand to="/app" compact />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-2 text-muted lg:hidden"
          aria-label="Cerrar menú"
        >
          <X className="size-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-6 scrollbar-thin">
        <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.22em] text-muted/70 uppercase">
          Menú principal
        </p>
        <nav className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
                    isActive
                      ? 'bg-gold/12 text-gold-soft'
                      : 'text-muted hover:bg-white/5 hover:text-cream',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'grid size-8 place-items-center rounded-lg border transition',
                        isActive
                          ? 'border-gold/30 bg-gold/10 text-gold'
                          : 'border-line/70 bg-coal text-muted group-hover:text-cream',
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    {item.label}
                    {isActive && <span className="ml-auto size-1.5 rounded-full bg-gold" />}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="mt-8 rounded-xl border border-line/70 bg-ink/50 p-3">
          <p className="text-[10px] font-bold tracking-[0.2em] text-muted/70 uppercase">
            Sitio público
          </p>
          <Link
            to="/"
            className="mt-2 flex items-center gap-2 text-xs font-semibold text-cream transition hover:text-gold"
          >
            <Globe2 className="size-3.5 text-gold" />
            Ver catálogo y reservar
          </Link>
        </div>
      </div>

      <div className="shrink-0 border-t border-line/70 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-ink/60 p-2.5">
          <Avatar name={displayName} src={user.empleado?.foto} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-cream">{displayName}</p>
            <p className="truncate text-[10px] text-muted">{roleLabel(user.rol)}</p>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="rounded-lg p-2 text-muted transition hover:bg-danger/10 hover:text-danger"
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-ink">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-line/70 bg-coal lg:block">
        {sidebar}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-label="Cerrar menú"
          />
          <aside className="relative h-full w-[280px] border-r border-line bg-coal">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line/70 bg-ink/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="lg:hidden">
            <Brand to="/app" compact />
          </div>
          <p className="hidden text-[10px] font-bold tracking-[0.22em] text-muted/70 uppercase lg:block">
            Panel de gestion
          </p>
          <div className="flex items-center gap-2">
            {esStaff && <AvisosBell />}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-line p-2 text-muted lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="size-5" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 pb-16 sm:px-6 lg:px-8 lg:py-9">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
