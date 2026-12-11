import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Globe2,
  HandCoins,
  RefreshCw,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '@/shared/components/Alert'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { EmptyState } from '@/shared/components/EmptyState'
import { PageHeader } from '@/shared/components/PageHeader'
import { Spinner } from '@/shared/components/Spinner'
import { StatCard } from '@/shared/components/StatCard'
import { useApiData } from '@/shared/hooks/useApiData'
import { estadoCitaInfo } from '@/shared/lib/citaStatus'
import { formatCurrency, formatDate, formatTime, todayISO } from '@/shared/lib/format'
import { dashboardApi } from '@/features/dashboard/api'
import { agendaApi } from '@/features/agenda/api'

export function DashboardPage() {
  const dashboard = useApiData(() => dashboardApi.get(), [])
  const agenda = useApiData(() => agendaApi.get({ fecha: todayISO() }), [])

  const data = dashboard.data
  const citasHoy = agenda.data?.dias.flatMap((dia) => dia.citas) ?? []
  const loading = dashboard.loading || agenda.loading

  const reload = () => {
    void dashboard.reload()
    void agenda.reload()
  }

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={formatDate(todayISO(), true)}
        title="Panel"
        description="Resumen operativo de la barbería y agenda del día."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={reload} icon={<RefreshCw className="size-3.5" />}>
              Actualizar
            </Button>
            <Link to="/app/citas">
              <Button size="sm" icon={<CalendarPlus className="size-3.5" />}>
                Nueva cita
              </Button>
            </Link>
          </>
        }
      />

      {dashboard.error && (
        <Alert tone="error" onClose={() => void dashboard.reload()}>
          {dashboard.error}
        </Alert>
      )}

      {loading && !data ? (
        <Spinner />
      ) : data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Citas hoy"
              value={data.citas.hoy}
              hint="Agenda vigente del día"
              icon={<CalendarDays className="size-5" />}
            />
            <StatCard
              label="Pendientes"
              value={data.citas.pendientes}
              hint="Sin confirmar en total"
              icon={<Clock3 className="size-5" />}
              accent="blue"
            />
            <StatCard
              label="Cobrado"
              value={formatCurrency(data.ventas.cobrado_periodo)}
              hint="Últimos 30 días"
              icon={<Wallet className="size-5" />}
              accent="green"
            />
            <StatCard
              label="Comisiones"
              value={formatCurrency(data.comisiones.pendiente)}
              hint="Pendientes de pago"
              icon={<HandCoins className="size-5" />}
              accent="red"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MiniStat
              icon={<CheckCircle2 className="size-4" />}
              label="Completadas"
              value={String(data.citas.completadas_periodo)}
            />
            <MiniStat
              icon={<TrendingUp className="size-4" />}
              label="Ventas imputadas"
              value={formatCurrency(data.ventas.imputado_periodo)}
            />
            <MiniStat
              icon={<UserPlus className="size-4" />}
              label="Clientes nuevos"
              value={String(data.clientes.nuevos_periodo)}
            />
            <MiniStat
              icon={<HandCoins className="size-4" />}
              label="Comisiones pagadas"
              value={formatCurrency(data.comisiones.pagado)}
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.5fr_0.7fr]">
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
                <div>
                  <h2 className="font-display text-2xl tracking-wide text-cream">Agenda de hoy</h2>
                  <p className="text-xs text-muted">
                    {agenda.loading ? 'Cargando...' : `${citasHoy.length} citas programadas`}
                  </p>
                </div>
                <Link
                  to="/app/agenda"
                  className="inline-flex items-center gap-1 text-xs font-bold text-gold transition hover:text-gold-soft"
                >
                  Ver agenda
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>

              {agenda.loading ? (
                <Spinner className="py-8" />
              ) : citasHoy.length === 0 ? (
                <EmptyState
                  icon={<CalendarDays className="size-5" />}
                  title="Sin citas para hoy"
                  description="La agenda está libre. Puedes crear una cita manualmente."
                  action={
                    <Link to="/app/citas">
                      <Button size="sm" variant="outline">
                        Crear cita
                      </Button>
                    </Link>
                  }
                  className="m-4 border-0"
                />
              ) : (
                <div className="divide-y divide-line/60">
                  {citasHoy.slice(0, 8).map((cita) => {
                    const info = estadoCitaInfo[cita.estado]

                    return (
                      <div
                        key={cita.id}
                        className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-white/2"
                      >
                        <div className="w-14 shrink-0">
                          <p className="font-display text-xl leading-none text-cream">
                            {formatTime(cita.fecha_hora_inicio)}
                          </p>
                          <p className="mt-0.5 text-[10px] text-muted">
                            {cita.servicio?.duracion_min ?? 0} min
                          </p>
                        </div>
                        <div className="h-9 w-px bg-line/80" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-cream">
                            {cita.cliente?.nombre ?? 'Cliente'}
                          </p>
                          <p className="truncate text-xs text-muted">
                            {cita.servicio?.nombre ?? 'Servicio'} · {cita.empleado?.nombre ?? 'Barbero'}
                          </p>
                        </div>
                        <Badge tone={info.tone}>{info.label}</Badge>
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>

            <div className="space-y-3">
              <Card className="p-5">
                <p className="text-[10px] font-bold tracking-[0.2em] text-muted uppercase">
                  Accesos rápidos
                </p>
                <div className="mt-3 space-y-2">
                  <QuickLink
                    to="/app/agenda"
                    icon={<CalendarDays className="size-4" />}
                    title="Agenda"
                    description="Vista diaria y semanal"
                  />
                  <QuickLink
                    to="/app/citas"
                    icon={<ClipboardList className="size-4" />}
                    title="Citas"
                    description="Listado y creación"
                  />
                  <QuickLink
                    to="/app/caja"
                    icon={<Wallet className="size-4" />}
                    title="Caja"
                    description="Cobros y cierre diario"
                  />
                  <QuickLink
                    to="/app/clientes"
                    icon={<Users className="size-4" />}
                    title="Clientes"
                    description="Datos y consentimiento"
                  />
                  <QuickLink
                    to="/"
                    icon={<Globe2 className="size-4" />}
                    title="Sitio público"
                    description="Catálogo y reservas"
                  />
                </div>
              </Card>

              <Card className="border-gold/20 bg-gold/5 p-5">
                <p className="text-[10px] font-bold tracking-[0.2em] text-gold uppercase">
                  Resumen del periodo
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Métricas calculadas para el rango predeterminado de los últimos 30 días.
                </p>
                <p className="mt-3 text-xs text-cream/80">
                  {formatDate(data.desde)} — {formatDate(data.hasta)}
                </p>
              </Card>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}

function MiniStat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <Card className="flex items-center gap-3 px-4 py-3.5">
      <span className="grid size-9 place-items-center rounded-lg bg-white/5 text-gold">{icon}</span>
      <div>
        <p className="text-[10px] font-bold tracking-wide text-muted uppercase">{label}</p>
        <p className="text-sm font-bold text-cream">{value}</p>
      </div>
    </Card>
  )
}

function QuickLink({
  to,
  icon,
  title,
  description,
}: {
  to: string
  icon: ReactNode
  title: string
  description: string
}) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-3 rounded-xl border border-line/70 bg-ink/40 p-3 transition hover:border-gold/35"
    >
      <span className="grid size-8 place-items-center rounded-lg bg-white/5 text-muted transition group-hover:text-gold">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold text-cream">{title}</span>
        <span className="block text-[10px] text-muted">{description}</span>
      </span>
      <ArrowRight className="size-3.5 text-muted transition group-hover:text-gold" />
    </Link>
  )
}
