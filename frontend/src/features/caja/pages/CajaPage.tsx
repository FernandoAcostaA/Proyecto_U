import {
  Banknote,
  CalendarCheck2,
  CheckCircle2,
  CreditCard,
  HandCoins,
  History,
  LockKeyhole,
  RefreshCw,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { EmptyState } from '@/shared/components/EmptyState'
import { Field, Input, Select, Textarea } from '@/shared/components/Field'
import { Modal } from '@/shared/components/Modal'
import { PageHeader } from '@/shared/components/PageHeader'
import { Spinner } from '@/shared/components/Spinner'
import { StatCard } from '@/shared/components/StatCard'
import { useApiData } from '@/shared/hooks/useApiData'
import { formatCurrency, formatDate, formatTime, todayISO } from '@/shared/lib/format'
import { confirmarAccion, notificarExito } from '@/shared/lib/sweetAlert'
import { cajaApi } from '@/features/caja/api'
import type { CajaResumen, CierreCaja } from '@/features/caja/types'
import { pagosApi } from '@/features/pagos/api'
import { RegistrarPagoModal } from '@/features/pagos/components/RegistrarPagoModal'
import type { MetodoPago, Pago } from '@/features/pagos/types'

const metodos: Array<{ value: MetodoPago; label: string }> = [
  { value: 'efectivo', label: 'Efectivo' },
  { value: 'tarjeta', label: 'Tarjeta' },
  { value: 'transferencia', label: 'Transferencia' },
  { value: 'qr', label: 'QR' },
  { value: 'otro', label: 'Otro' },
]

const estadoPagoInfo = {
  pendiente: { label: 'Pendiente', tone: 'warning' as const },
  pagado: { label: 'Pagado', tone: 'success' as const },
  reembolsado: { label: 'Reembolsado', tone: 'danger' as const },
}

export function CajaPage() {
  const [fecha, setFecha] = useState(todayISO())
  const [pagoOpen, setPagoOpen] = useState(false)
  const [cierreOpen, setCierreOpen] = useState(false)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [actionError, setActionError] = useState('')

  const resumen = useApiData(() => cajaApi.resumen(fecha), [fecha])
  const pagos = useApiData(() => pagosApi.list({ fecha, page: 1 }), [fecha])
  const cierres = useApiData(() => cajaApi.cierres(), [])

  const cierreDia = cierres.data?.data.find((cierre) => cierre.fecha === fecha)
  const listaPagos = pagos.data?.data ?? []

  const reload = () => {
    void resumen.reload()
    void pagos.reload()
    void cierres.reload()
  }

  const cambiarMetodo = async (pago: Pago, metodo: MetodoPago) => {
    setUpdatingId(pago.id)
    setActionError('')

    try {
      await pagosApi.cambiarEstado(pago.id, pago.estado, metodo)
      notificarExito('Método de pago actualizado')
      void pagos.reload()
      void resumen.reload()
    } catch (caught) {
      setActionError(getApiError(caught))
    } finally {
      setUpdatingId(null)
    }
  }

  const cerrarCaja = async () => {
    const confirmado = await confirmarAccion({
      title: '¿Cerrar la caja del día?',
      text: `Se guardará el resumen de ${formatDate(fecha, true)} y no podrá cerrarse dos veces.`,
      icon: 'question',
      confirmButtonText: 'Sí, cerrar caja',
    })

    if (confirmado) setCierreOpen(true)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={formatDate(fecha, true)}
        title="Caja"
        description="Cobros del día, comisiones generadas y cierre de caja."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={reload}
              icon={<RefreshCw className="size-3.5" />}
            >
              Actualizar
            </Button>
            <Button
              size="sm"
              onClick={() => setPagoOpen(true)}
              icon={<Banknote className="size-3.5" />}
            >
              Registrar pago
            </Button>
          </>
        }
      />

      {(resumen.error || pagos.error) && (
        <Alert tone="error">{resumen.error || pagos.error}</Alert>
      )}
      {actionError && (
        <Alert tone="error" onClose={() => setActionError('')}>
          {actionError}
        </Alert>
      )}

      <Card className="p-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <Field label="Fecha de caja" className="sm:w-56">
            <Input
              type="date"
              value={fecha}
              max={todayISO()}
              onChange={(event) => {
                if (event.target.value) setFecha(event.target.value)
              }}
            />
          </Field>
          <div className="flex flex-wrap items-center gap-2">
            {cierreDia ? (
              <Badge tone="success">
                <CheckCircle2 className="mr-1 size-3" />
                Caja cerrada
              </Badge>
            ) : (
              <Badge tone="warning">Caja abierta</Badge>
            )}
            <Button
              variant={cierreDia ? 'outline' : 'secondary'}
              size="sm"
              disabled={Boolean(cierreDia)}
              onClick={() => void cerrarCaja()}
              icon={<LockKeyhole className="size-3.5" />}
            >
              Cerrar caja
            </Button>
          </div>
        </div>
      </Card>

      {resumen.loading && !resumen.data ? (
        <Spinner />
      ) : resumen.data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Cobrado"
              value={formatCurrency(resumen.data.total_cobrado)}
              hint={`${resumen.data.cantidad_pagos} pagos registrados`}
              icon={<Wallet className="size-5" />}
              accent="green"
            />
            <StatCard
              label="Citas atendidas"
              value={resumen.data.cantidad_citas}
              hint="Completadas con comisión"
              icon={<CalendarCheck2 className="size-5" />}
              accent="blue"
            />
            <StatCard
              label="Comisiones"
              value={formatCurrency(resumen.data.total_comisiones)}
              hint={`${formatCurrency(resumen.data.total_pendiente_comisiones)} pendientes`}
              icon={<HandCoins className="size-5" />}
              accent="red"
            />
            <StatCard
              label="Para barbería"
              value={formatCurrency(resumen.data.total_barberia)}
              hint="Margen del día"
              icon={<TrendingUp className="size-5" />}
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl tracking-wide text-cream">Por método</h2>
                <Badge tone="gold">{resumen.data.por_metodo.length} métodos</Badge>
              </div>

              {resumen.data.por_metodo.length === 0 ? (
                <p className="mt-5 text-sm text-muted">Todavía no hay cobros registrados hoy.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {resumen.data.por_metodo.map((metodo) => {
                    const porcentaje =
                      resumen.data && resumen.data.total_cobrado > 0
                        ? Math.round((metodo.total / resumen.data.total_cobrado) * 100)
                        : 0

                    return (
                      <div key={metodo.metodo}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 font-bold text-cream capitalize">
                            <CreditCard className="size-3.5 text-gold/70" />
                            {metodo.metodo}
                          </span>
                          <span className="text-muted">
                            {formatCurrency(metodo.total)} · {metodo.cantidad}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line/60">
                          <div className="h-full rounded-full bg-gold" style={{ width: `${porcentaje}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>

            <Card className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
                <div>
                  <h2 className="font-display text-2xl tracking-wide text-cream">Pagos del día</h2>
                  <p className="text-xs text-muted">
                    {pagos.loading ? 'Cargando…' : `${pagos.data?.meta?.total ?? listaPagos.length} movimientos`}
                  </p>
                </div>
              </div>

              {pagos.loading ? (
                <Spinner className="py-10" />
              ) : listaPagos.length === 0 ? (
                <EmptyState
                  icon={<Banknote className="size-5" />}
                  title="Sin pagos"
                  description="No hay pagos registrados para la fecha seleccionada."
                  className="m-4 border-0"
                />
              ) : (
                <div className="divide-y divide-line/60">
                  {listaPagos.map((pago) => {
                    const estado = estadoPagoInfo[pago.estado]

                    return (
                      <div key={pago.id} className="px-5 py-3.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-cream">
                              {pago.cita?.cliente ?? 'Cliente'}
                            </p>
                            <p className="truncate text-xs text-muted">
                              {pago.cita?.servicio ?? 'Servicio'} · {pago.cita?.empleado ?? 'Barbero'}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-display text-xl leading-none text-gold">
                              {formatCurrency(pago.monto)}
                            </p>
                            <p className="mt-1 text-[10px] text-muted">
                              {pago.pagado_en ? formatTime(pago.pagado_en) : '—'}
                            </p>
                          </div>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <Badge tone={estado.tone}>{estado.label}</Badge>
                          <Select
                            value={pago.metodo}
                            disabled={updatingId === pago.id}
                            onChange={(event) =>
                              void cambiarMetodo(pago, event.target.value as MetodoPago)
                            }
                            className="h-8 w-36 text-xs"
                            aria-label="Cambiar método de pago"
                          >
                            {metodos.map((metodo) => (
                              <option key={metodo.value} value={metodo.value}>
                                {metodo.label}
                              </option>
                            ))}
                          </Select>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="border-b border-line/70 px-5 py-4">
              <h2 className="font-display text-2xl tracking-wide text-cream">Comisiones por barbero</h2>
            </div>
            {resumen.data.por_empleado.length === 0 ? (
              <p className="px-5 py-8 text-sm text-muted">Sin comisiones generadas para esta fecha.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-coal/60 text-[10px] tracking-[0.14em] text-muted uppercase">
                    <tr>
                      <th className="px-5 py-3 font-bold">Barbero</th>
                      <th className="px-5 py-3 font-bold">Citas</th>
                      <th className="px-5 py-3 font-bold">Comisión</th>
                      <th className="px-5 py-3 font-bold">Barbería</th>
                      <th className="px-5 py-3 font-bold">Pendiente</th>
                      <th className="px-5 py-3 text-right font-bold">Generado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {resumen.data.por_empleado.map((fila) => (
                      <tr key={fila.empleado_id}>
                        <td className="px-5 py-3 font-bold text-cream">{fila.empleado}</td>
                        <td className="px-5 py-3 text-muted">{fila.cantidad_citas}</td>
                        <td className="px-5 py-3 text-muted">{formatCurrency(fila.monto_total)}</td>
                        <td className="px-5 py-3 text-muted">{formatCurrency(fila.monto_barberia)}</td>
                        <td className="px-5 py-3 text-danger">{formatCurrency(fila.pendiente)}</td>
                        <td className="px-5 py-3 text-right font-bold text-cream">
                          {formatCurrency(fila.total_generado)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 font-display text-2xl tracking-wide text-cream">
                <History className="size-5 text-gold" />
                Últimos cierres
              </h2>
              <Badge tone="neutral">{cierres.data?.meta?.total ?? 0} total</Badge>
            </div>
            {cierres.loading ? (
              <Spinner className="py-8" />
            ) : (cierres.data?.data.length ?? 0) === 0 ? (
              <p className="mt-4 text-sm text-muted">Aún no se ha cerrado la caja.</p>
            ) : (
              <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {cierres.data?.data.slice(0, 6).map((cierre) => (
                  <CierreCard key={cierre.id} cierre={cierre} />
                ))}
              </div>
            )}
          </Card>
        </>
      ) : null}

      <RegistrarPagoModal
        open={pagoOpen}
        onClose={() => setPagoOpen(false)}
        onSaved={() => {
          void pagos.reload()
          void resumen.reload()
        }}
      />

      <CerrarCajaModal
        key={`${fecha}-${cierreOpen}`}
        open={cierreOpen}
        fecha={fecha}
        resumen={resumen.data}
        onClose={() => setCierreOpen(false)}
        onSaved={() => {
          setCierreOpen(false)
          reload()
        }}
      />
    </div>
  )
}

function CierreCard({ cierre }: { cierre: CierreCaja }) {
  return (
    <div className="rounded-xl border border-line/70 bg-ink/40 p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-cream">{formatDate(cierre.fecha ?? '', true)}</p>
          <p className="mt-0.5 text-[10px] text-muted">
            {cierre.cantidad_pagos} pagos · {cierre.cantidad_citas} citas
          </p>
        </div>
        <Badge tone="success">Cerrada</Badge>
      </div>
      <p className="mt-3 font-display text-2xl leading-none text-gold">
        {formatCurrency(cierre.total_cobrado)}
      </p>
      {cierre.cerrado_por && (
        <p className="mt-2 text-[10px] text-muted">Por {cierre.cerrado_por.email}</p>
      )}
    </div>
  )
}

function CerrarCajaModal({
  open,
  fecha,
  resumen,
  onClose,
  onSaved,
}: {
  open: boolean
  fecha: string
  resumen: CajaResumen | null
  onClose: () => void
  onSaved: () => void
}) {
  const [notas, setNotas] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setNotas('')
    setError('')
  }, [open])

  const submit = async () => {
    setSaving(true)
    setError('')

    try {
      await cajaApi.cerrar({ fecha, ...(notas.trim() ? { notas: notas.trim() } : {}) })
      notificarExito('Caja cerrada')
      onSaved()
    } catch (caught) {
      setError(getApiError(caught))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cerrar caja"
      description={`Confirma el resumen de ${formatDate(fecha, true)} antes de guardar el cierre.`}
    >
      {resumen && (
        <div className="mb-4 grid grid-cols-2 gap-2">
          <ResumenLinea label="Cobrado" value={formatCurrency(resumen.total_cobrado)} />
          <ResumenLinea label="Pagos" value={String(resumen.cantidad_pagos)} />
          <ResumenLinea label="Comisiones" value={formatCurrency(resumen.total_comisiones)} />
          <ResumenLinea label="Pendiente" value={formatCurrency(resumen.total_pendiente_comisiones)} />
        </div>
      )}

      {error && (
        <Alert tone="error" className="mb-4">
          {error}
        </Alert>
      )}

      <Field label="Notas del cierre" hint="Opcional: incidencias, faltantes o comentarios del día.">
        <Textarea
          value={notas}
          onChange={(event) => setNotas(event.target.value)}
          placeholder="Ej. Caja sin novedades."
          maxLength={1000}
        />
      </Field>

      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onClose} disabled={saving}>
          Cancelar
        </Button>
        <Button
          loading={saving}
          onClick={() => void submit()}
          icon={<LockKeyhole className="size-4" />}
        >
          Confirmar cierre
        </Button>
      </div>
    </Modal>
  )
}

function ResumenLinea({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line/70 bg-ink/40 p-2.5">
      <p className="text-[10px] font-bold tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-1 text-sm font-bold text-cream">{value}</p>
    </div>
  )
}
