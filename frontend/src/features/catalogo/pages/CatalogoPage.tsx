import {
  ArrowRight,
  CalendarCheck,
  Clock3,
  LogIn,
  MapPin,
  Scissors,
  Sparkles,
  Star,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '@/shared/components/Alert'
import { Avatar } from '@/shared/components/Avatar'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import { formatCurrency, formatDuration, getInitials, todayISO } from '@/shared/lib/format'
import { precioConPromocion, promocionVigente } from '@/shared/lib/promociones'
import { roleHome, roleLabel } from '@/shared/lib/roles'
import type { Empleado, Servicio } from '@/shared/types'
import { LogoutButton } from '@/features/auth/components/LogoutButton'
import { useAuth } from '@/features/auth/context/AuthContext'
import { StarRating } from '@/features/calificaciones/components/StarRating'
import { catalogoApi } from '@/features/catalogo/api'
import { ReservaForm } from '@/features/catalogo/components/ReservaForm'

const serviceGradients = [
  'from-[#2a2114] via-[#1d1911] to-[#111114]',
  'from-[#1c2320] via-[#151b19] to-[#111114]',
  'from-[#241b1b] via-[#1b1515] to-[#111114]',
  'from-[#1b1d27] via-[#151720] to-[#111114]',
]

export function CatalogoPage() {
  const { data, loading, error, reload } = useApiData(() => catalogoApi.getCatalogo(), [])
  const [initialServiceId, setInitialServiceId] = useState<number>()
  const [initialEmpleadoId, setInitialEmpleadoId] = useState<number>()
  const [empleadoSelectionVersion, setEmpleadoSelectionVersion] = useState(0)

  const scrollToBooking = () => {
    document.getElementById('reservar')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const reservarServicio = (servicio: Servicio) => {
    setInitialServiceId(servicio.id)
    scrollToBooking()
  }

  const reservarBarbero = (empleado: Empleado) => {
    setInitialEmpleadoId(empleado.id)
    setEmpleadoSelectionVersion((current) => current + 1)
    scrollToBooking()
  }

  const promedios = (data?.barberos ?? [])
    .map((barbero) => barbero.calificacion_promedio)
    .filter((valor): valor is number => typeof valor === 'number' && valor > 0)
  const promedioGeneral = promedios.length
    ? promedios.reduce((total, valor) => total + valor, 0) / promedios.length
    : null

  return (
    <>
      <Hero
        onReserve={scrollToBooking}
        barberCount={data?.barberos.length}
        promedio={promedioGeneral}
      />

      <section
        id="servicios"
        className="scroll-mt-20 border-y border-line/60 bg-coal/50 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[11px] font-bold tracking-[0.24em] text-gold uppercase">
                Servicios
              </p>
              <h2 className="mt-2 font-display text-5xl leading-none tracking-wide text-cream sm:text-6xl">
                Precisión en cada detalle
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-muted">
              Elige el servicio que necesitas. Todos incluyen asesoría de estilo, acabado prolijo y
              productos de primera calidad.
            </p>
          </div>

          {loading ? (
            <Spinner />
          ) : error ? (
            <Alert tone="error" className="mt-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span>{error}</span>
                <Button size="sm" variant="outline" onClick={() => void reload()}>
                  Reintentar
                </Button>
              </div>
            </Alert>
          ) : (
            <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {data?.servicios.map((servicio, index) => (
                <ServiceCard
                  key={servicio.id}
                  servicio={servicio}
                  gradient={serviceGradients[index % serviceGradients.length]}
                  onReserve={() => reservarServicio(servicio)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="barberos" className="scroll-mt-20 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[11px] font-bold tracking-[0.24em] text-gold uppercase">
                El equipo
              </p>
              <h2 className="mt-2 font-display text-5xl leading-none tracking-wide text-cream sm:text-6xl">
                Manos que saben
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-muted">
              Barberos especializados en distintos estilos. Encuentra al indicado para tu próximo
              corte.
            </p>
          </div>

          {loading ? (
            <Spinner />
          ) : (
            <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {data?.barberos.map((barbero) => (
                <BarberCard
                  key={barbero.id}
                  barbero={barbero}
                  onReserve={() => reservarBarbero(barbero)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="reservar" className="scroll-mt-24 border-y border-line/60 bg-coal/60 py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14 lg:px-8">
          <div className="lg:pt-3">
            <p className="text-[11px] font-bold tracking-[0.24em] text-gold uppercase">
              Reserva fácil
            </p>
            <h2 className="mt-2 font-display text-5xl leading-[0.95] tracking-wide text-cream sm:text-6xl">
              Tu silla te está esperando
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Elige servicio, barbero y horario en menos de un minuto. Te enviaremos un enlace
              para confirmar tu número y dejar la cita asegurada.
            </p>

            <div className="mt-8 space-y-4">
              {[
                {
                  icon: Scissors,
                  title: 'Elige tu servicio',
                  text: 'Corte clásico, fade, barba o un cambio completo.',
                },
                {
                  icon: Users,
                  title: 'Selecciona a tu barbero',
                  text: 'Disponibilidad real según especialidad y horario.',
                },
                {
                  icon: CalendarCheck,
                  title: 'Confirma y listo',
                  text: 'Recibe la confirmación y llega a tu cita sin esperas.',
                },
              ].map(({ icon: Icon, title, text }, index) => (
                <div key={title} className="flex gap-3.5">
                  <span className="relative grid size-10 shrink-0 place-items-center rounded-xl border border-gold/25 bg-gold/10 text-gold">
                    <Icon className="size-4.5" />
                    <span className="absolute -top-1.5 -right-1.5 grid size-4 place-items-center rounded-full bg-gold text-[9px] font-bold text-ink">
                      {index + 1}
                    </span>
                  </span>
                  <div>
                    <p className="text-sm font-bold text-cream">{title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">{text}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-4 border-t border-line/60 pt-5 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5 text-gold" />
                Av. Principal 123, Santa Cruz, Bolivia
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="size-3.5 text-gold" />
                Lun - Sáb · 09:00 a 18:00
              </span>
            </div>
          </div>

          {data ? (
            <ReservaForm
              catalogo={data}
              initialServiceId={initialServiceId}
              initialEmpleadoId={initialEmpleadoId}
              empleadoSelectionVersion={empleadoSelectionVersion}
            />
          ) : (
            <Card className="p-6">
              <Spinner />
            </Card>
          )}
        </div>
      </section>
    </>
  )
}

function Hero({
  onReserve,
  barberCount,
  promedio,
}: {
  onReserve: () => void
  barberCount?: number
  promedio?: number | null
}) {
  const { user, status } = useAuth()
  const promedioLabel = promedio ? promedio.toFixed(1) : 'Nuevo'
  const displayName =
    user?.empleado?.nombre ?? user?.cliente?.nombre ?? user?.email.split('@')[0] ?? ''

  return (
    <section className="relative overflow-hidden border-b border-line/60">
      <div className="absolute inset-0 bg-grid opacity-60" />
      <div className="absolute top-0 left-1/2 h-[34rem] w-[52rem] -translate-x-1/2 rounded-full bg-gold/8 blur-[120px]" />
      <div className="relative mx-auto grid min-h-[calc(100vh-4.5rem)] max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-20">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-gold/8 px-3 py-1.5 text-[10px] font-bold tracking-[0.2em] text-gold-soft uppercase">
            <Sparkles className="size-3" />
            Barbería de autor · Santa Cruz
          </p>

          <h1 className="mt-6 font-display text-[4.4rem] leading-[0.86] tracking-wide text-cream sm:text-[6rem] lg:text-[7rem]">
            CORTE PRECISO.
            <br />
            <span className="text-gold">ESTILO SIN RUIDO.</span>
          </h1>

          <p className="mt-6 max-w-lg text-base leading-relaxed text-muted">
            En Blackhound no solo cortamos cabello. Construimos una imagen que habla por ti, con
            técnica, detalle y una experiencia sin prisas.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" onClick={onReserve} icon={<CalendarCheck className="size-4" />}>
              Reservar ahora
            </Button>
            <a href="#servicios">
              <Button size="lg" variant="outline">
                Ver servicios
                <ArrowRight className="size-4" />
              </Button>
            </a>
          </div>

          {status === 'loading' ? (
            <div className="mt-5 flex items-center gap-2 rounded-2xl border border-line/70 bg-coal/55 px-3.5 py-3 text-xs text-muted">
              <span className="size-2 animate-pulse rounded-full bg-gold" />
              Verificando tu sesión...
            </div>
          ) : user ? (
            <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-gold/20 bg-gold/6 p-3.5 sm:flex-row sm:items-center">
              <Avatar name={displayName} src={user.empleado?.foto} size="md" />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold tracking-[0.2em] text-gold uppercase">
                  Sesión iniciada
                </p>
                <p className="mt-0.5 truncate text-sm font-bold text-cream">{displayName}</p>
                <p className="truncate text-[11px] text-muted">
                  {roleLabel(user.rol)} · {user.email}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to={roleHome(user.rol)}>
                  <Button size="sm" variant="outline">
                    Mi panel
                    <ArrowRight className="size-3.5" />
                  </Button>
                </Link>
                <LogoutButton />
              </div>
            </div>
          ) : (
            <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-line/70 bg-coal/55 p-3.5 sm:flex-row sm:items-center">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-gold/25 bg-gold/10 text-gold">
                <LogIn className="size-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold tracking-[0.2em] text-gold uppercase">
                  Acceso al panel
                </p>
                <p className="mt-0.5 text-sm font-bold text-cream">
                  Inicia sesión para gestionar tus citas
                </p>
                <p className="text-[11px] leading-relaxed text-muted">
                  Accede a tu cuenta o crea una nueva en segundos.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to="/login">
                  <Button size="sm">Iniciar sesión</Button>
                </Link>
                <Link to="/registro">
                  <Button size="sm" variant="outline">
                    Crear cuenta
                  </Button>
                </Link>
              </div>
            </div>
          )}

          <div className="mt-10 flex flex-wrap gap-x-8 gap-y-4 border-t border-line/60 pt-6">
            <div>
              <p className="font-display text-3xl leading-none text-cream">{promedioLabel}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted">
                <Star className="size-3 fill-gold text-gold" />
                Calificación promedio
              </p>
            </div>
            <div>
              <p className="font-display text-3xl leading-none text-cream">
                {barberCount ? `${barberCount}+` : '7+'}
              </p>
              <p className="mt-1 text-[11px] text-muted">Barberos especialistas</p>
            </div>
            <div>
              <p className="font-display text-3xl leading-none text-cream">24/7</p>
              <p className="mt-1 text-[11px] text-muted">Reservas en línea</p>
            </div>
          </div>
        </div>

        <div className="relative mx-auto hidden w-full max-w-md lg:block">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-line bg-gradient-to-br from-[#242016] via-[#17161a] to-[#0e0e11] p-6 shadow-2xl">
            <div className="absolute inset-0 bg-grid opacity-40" />
            <div className="absolute -top-16 -right-10 size-56 rounded-full bg-gold/15 blur-[70px]" />
            <div className="absolute right-6 bottom-6 size-40 rounded-full border border-gold/20" />
            <div className="absolute right-10 bottom-10 size-28 rounded-full border border-gold/15" />

            <div className="relative flex h-full flex-col justify-between">
              <div className="flex items-start justify-between">
                <span className="rounded-full border border-line bg-ink/60 px-3 py-1 text-[9px] font-bold tracking-[0.18em] text-muted uppercase">
                  Est. 2024
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold text-ink">
                  <Star className="size-3 fill-ink" />
                  {promedioLabel}
                </span>
              </div>

              <div className="relative">
                <p className="font-display text-[11rem] leading-[0.7] tracking-tighter text-gold/15">
                  BH
                </p>
                <div className="absolute right-2 bottom-4 w-52 rounded-2xl border border-line/80 bg-ink/80 p-4 backdrop-blur">
                  <p className="text-[9px] font-bold tracking-[0.2em] text-gold uppercase">
                    Próximo turno
                  </p>
                  <p className="mt-2 font-display text-3xl leading-none text-cream">HOY · 16:30</p>
                  <p className="mt-1 text-[11px] text-muted">Corte + barba · 45 min</p>
                  <div className="mt-3 flex items-center gap-2 border-t border-line/70 pt-3">
                    <span className="size-2 rounded-full bg-success" />
                    <span className="text-[10px] text-muted">Disponibilidad en tiempo real</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[9px] font-bold tracking-[0.22em] text-muted uppercase">
                    Blackhound
                  </p>
                  <p className="mt-1 text-xs text-cream">Barber Studio</p>
                </div>
                <Scissors className="size-5 text-gold/60" />
              </div>
            </div>
          </div>

          <div className="absolute -bottom-5 -left-6 rounded-2xl border border-line bg-coal p-4 shadow-xl">
            <p className="text-[9px] font-bold tracking-[0.2em] text-gold uppercase">Experiencia</p>
            <p className="mt-1 text-sm font-bold text-cream">Sin filas. Sin esperas.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

function ServiceCard({
  servicio,
  gradient,
  onReserve,
}: {
  servicio: Servicio
  gradient: string
  onReserve: () => void
}) {
  const promocion = promocionVigente(servicio.promociones, todayISO(), servicio.id)
  const precioOferta = precioConPromocion(servicio.precio, promocion)

  return (
    <Card hover className="group flex flex-col overflow-hidden">
      <div className={`relative h-36 overflow-hidden bg-gradient-to-br ${gradient} p-4`}>
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="absolute -right-6 -bottom-6 size-28 rounded-full border border-gold/15" />
        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="grid size-10 place-items-center rounded-xl border border-gold/25 bg-gold/10 text-gold">
              <Scissors className="size-4.5" />
            </span>
            <div className="flex flex-col items-end gap-1">
              {precioOferta != null && (
                <span className="rounded-full border border-gold bg-gold px-2 py-0.5 text-[10px] font-bold text-ink uppercase">
                  -{promocion?.porcentaje_descuento}%
                </span>
              )}
              <span
                className={`rounded-full border px-2.5 py-1 text-xs font-bold ${
                  precioOferta != null
                    ? 'border-line/80 bg-ink/60 text-muted line-through'
                    : 'border-line/80 bg-ink/60 text-cream'
                }`}
              >
                {formatCurrency(servicio.precio)}
              </span>
              {precioOferta != null && (
                <span className="rounded-full border border-gold/50 bg-gold/15 px-2.5 py-1 text-xs font-bold text-gold-soft">
                  {formatCurrency(precioOferta)}
                </span>
              )}
            </div>
          </div>
          <p className="text-[10px] font-bold tracking-[0.18em] text-muted uppercase">
            {formatDuration(servicio.duracion_min)}
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-2xl leading-none tracking-wide text-cream">
          {servicio.nombre}
        </h3>
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
          {servicio.descripcion ?? 'Acabado profesional adaptado a tu estilo y tipo de cabello.'}
        </p>
        <div className="mt-auto flex items-center justify-between pt-4">
          <span className="inline-flex items-center gap-1 text-[11px] text-muted">
            <Star className="size-3 fill-gold text-gold" />
            {servicio.calificacion_promedio
              ? servicio.calificacion_promedio.toFixed(1)
              : 'Nuevo'}
          </span>
          <button
            type="button"
            onClick={onReserve}
            className="inline-flex items-center gap-1 text-xs font-bold text-gold transition hover:text-gold-soft"
          >
            Reservar
            <ArrowRight className="size-3.5" />
          </button>
        </div>
      </div>
    </Card>
  )
}

function BarberCard({
  barbero,
  onReserve,
}: {
  barbero: Empleado
  onReserve: () => void
}) {
  const servicios = barbero.servicios ?? []
  const nombreCorto = barbero.nombre.split(' ')[0]
  const calificacion = barbero.calificacion_promedio
  const totalCalificaciones = barbero.total_calificaciones ?? 0

  return (
    <Card hover className="group flex h-full flex-col overflow-hidden">
      <div className="relative aspect-[4/3] overflow-hidden">
        {barbero.foto ? (
          <img
            src={barbero.foto}
            alt={barbero.nombre}
            className="h-full w-full object-cover object-top transition duration-700 group-hover:scale-[1.04]"
            style={{
              maskImage:
                'linear-gradient(to top, transparent 0%, rgba(0, 0, 0, 0.35) 12%, black 32%)',
              WebkitMaskImage:
                'linear-gradient(to top, transparent 0%, rgba(0, 0, 0, 0.35) 12%, black 32%)',
            }}
          />
        ) : (
          <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#211d15] via-[#16161a] to-[#101013] bg-grid">
            <span className="font-display text-7xl tracking-wider text-gold/25">
              {getInitials(barbero.nombre)}
            </span>
            <Scissors className="absolute top-4 right-4 size-5 text-gold/40" />
          </div>
        )}

        <div className="absolute -top-10 -right-10 size-32 rounded-full border border-gold/15" />

        <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full border border-white/10 bg-ink/75 px-2.5 py-1 text-[10px] font-bold text-cream backdrop-blur">
          <Star className="size-3 fill-gold text-gold" />
          {calificacion ? calificacion.toFixed(1) : 'Nuevo'}
        </span>

        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-ink/55 px-2.5 py-1 text-[9px] font-bold tracking-[0.16em] text-cream/80 uppercase backdrop-blur">
          <Scissors className="size-3 text-gold" />
          Barbero
        </span>

        <button
          type="button"
          onClick={onReserve}
          className="absolute inset-0 z-10 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold/70"
          aria-label={`Seleccionar a ${barbero.nombre} y reservar`}
        />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-2xl leading-none tracking-wide text-cream">
          {barbero.nombre}
        </h3>
        <div className="mt-1.5 flex items-center gap-1.5">
          <StarRating value={calificacion ?? 0} size="sm" />
          <span className="text-[11px] font-bold text-cream">
            {calificacion ? `${calificacion.toFixed(1)}/5` : 'Sin reseñas'}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-muted">
          {totalCalificaciones
            ? `${totalCalificaciones} reseñas de clientes`
            : 'Disponible para tu próximo corte'}
        </p>

        {totalCalificaciones > 0 && (
          <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-lg border border-line/60 bg-ink/35 px-2.5 py-2 text-[10px]">
            <span className="text-muted">
              Barbero{' '}
              <strong className="text-cream">
                {barbero.calificacion_barbero_promedio?.toFixed(1) ?? '—'}
              </strong>
            </span>
            <span className="text-muted">
              Atención{' '}
              <strong className="text-cream">
                {barbero.calificacion_atencion_promedio?.toFixed(1) ?? '—'}
              </strong>
            </span>
          </div>
        )}

        <div className="mt-3 flex flex-wrap gap-1.5">
          {servicios.slice(0, 3).map((servicio) => (
            <span
              key={servicio.id}
              className="rounded-md border border-line/70 bg-ink/40 px-2 py-1 text-[10px] text-muted"
            >
              {servicio.nombre}
            </span>
          ))}
          {servicios.length > 3 && (
            <span className="rounded-md border border-gold/20 bg-gold/5 px-2 py-1 text-[10px] font-bold text-gold-soft">
              +{servicios.length - 3}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onReserve}
          className="mt-auto flex w-full items-center justify-between rounded-xl border border-line/70 bg-ink/30 px-3.5 py-2.5 text-left text-xs font-bold text-cream transition hover:border-gold/50 hover:bg-gold/10 hover:text-gold"
        >
          <span>Reservar con {nombreCorto}</span>
          <span className="grid size-7 place-items-center rounded-lg border border-line/80 bg-smoke text-gold transition group-hover:border-gold/30">
            <ArrowRight className="size-3.5" />
          </span>
        </button>
      </div>
    </Card>
  )
}
