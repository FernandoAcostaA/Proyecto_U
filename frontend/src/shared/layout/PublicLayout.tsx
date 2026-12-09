import { ArrowUpRight, AtSign, CalendarCheck, Clock3, LogIn, MapPin } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import { Avatar } from '@/shared/components/Avatar'
import { Brand } from '@/shared/components/Brand'
import { Button } from '@/shared/components/Button'
import { roleHome, roleLabel } from '@/shared/lib/roles'
import { LogoutButton } from '@/features/auth/components/LogoutButton'
import { useAuth } from '@/features/auth/context/AuthContext'

const currentYear = new Date().getFullYear()

export function PublicLayout() {
  const { user, status } = useAuth()
  const displayName =
    user?.empleado?.nombre ?? user?.cliente?.nombre ?? user?.email.split('@')[0] ?? ''
  const reservaPath = user?.rol === 'cliente' ? '/app/reservar' : '/#reservar'

  return (
    <div className="min-h-screen bg-ink">
      <header className="sticky top-0 z-40 border-b border-line/60 bg-ink/85 backdrop-blur-xl">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Brand />
          <nav className="hidden items-center gap-7 text-xs font-bold tracking-[0.16em] text-muted uppercase md:flex">
            <Link to="/#servicios" className="transition hover:text-gold">
              Servicios
            </Link>
            <Link to="/#barberos" className="transition hover:text-gold">
              Barberos
            </Link>
            <Link to={reservaPath} className="transition hover:text-gold">
              Reservar
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            {status === 'loading' ? (
              <span className="hidden h-9 items-center rounded-lg border border-line px-3 text-[10px] font-bold text-muted sm:inline-flex">
                Sesión...
              </span>
            ) : user ? (
              <>
                <div className="hidden items-center gap-2 rounded-xl border border-line/70 bg-coal/70 px-2.5 py-1.5 lg:flex">
                  <Avatar name={displayName} src={user.empleado?.foto} size="sm" />
                  <div className="min-w-0">
                    <p className="max-w-28 truncate text-[11px] font-bold text-cream">
                      {displayName}
                    </p>
                    <p className="text-[9px] text-muted">{roleLabel(user.rol)}</p>
                  </div>
                </div>
                <Link to={roleHome(user.rol)} className="hidden sm:block">
                  <Button size="sm" variant="outline">
                    Mi panel
                    <ArrowUpRight className="size-3.5" />
                  </Button>
                </Link>
                <span className="sm:hidden">
                  <LogoutButton compact />
                </span>
                <span className="hidden sm:block">
                  <LogoutButton />
                </span>
              </>
            ) : (
              <>
                <Link to="/login" className="hidden sm:block">
                  <Button size="sm" variant="ghost">
                    Ingresar
                  </Button>
                </Link>
                <Link
                  to="/login"
                  className="grid size-9 place-items-center rounded-lg border border-line text-muted transition hover:border-gold/40 hover:text-gold sm:hidden"
                  aria-label="Ingresar"
                >
                  <LogIn className="size-4" />
                </Link>
              </>
            )}
            <Link to={reservaPath}>
              <Button size="sm" icon={<CalendarCheck className="size-3.5" />}>
                Reservar
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <Outlet />

      <footer className="border-t border-line/60 bg-coal">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
          <div className="lg:col-span-2">
            <Brand />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              Cortes precisos, atención personalizada y una experiencia pensada para que salgas
              con la mejor versión de tu estilo.
            </p>
            <div className="mt-5 flex gap-2">
              <span className="grid size-9 place-items-center rounded-lg border border-line text-muted">
                <AtSign className="size-4" />
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-[11px] font-bold tracking-[0.2em] text-gold uppercase">Visítanos</h3>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              <li className="flex gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-gold/70" />
                Av. Principal 123, Santa Cruz, Bolivia
              </li>
              <li className="flex gap-2.5">
                <Clock3 className="mt-0.5 size-4 shrink-0 text-gold/70" />
                Lun - Sáb · 09:00 a 18:00
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-bold tracking-[0.2em] text-gold uppercase">Reservas</h3>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Agenda en línea las 24 horas. Recibirás la confirmación por WhatsApp.
            </p>
            <Link
              to={reservaPath}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-cream transition hover:text-gold"
            >
              Reservar ahora
              <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>
        <div className="border-t border-line/60 py-5 text-center text-[11px] text-muted/60">
          © {currentYear} Blackhound Barber Studio. Todos los derechos reservados.
        </div>
      </footer>
    </div>
  )
}

