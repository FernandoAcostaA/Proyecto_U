import { Pencil, Plus, Tag, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { EmptyState } from '@/shared/components/EmptyState'
import { PageHeader } from '@/shared/components/PageHeader'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import { todayISO } from '@/shared/lib/format'
import { confirmarAccion, notificarExito } from '@/shared/lib/sweetAlert'
import type { Promocion } from '@/shared/types'
import { promocionesApi } from '@/features/promociones/api'
import { PromocionFormModal } from '@/features/promociones/components/PromocionFormModal'

type EstadoPromocion = 'activa' | 'inactiva' | 'proxima' | 'vencida'

function estadoDe(promocion: Promocion): { estado: EstadoPromocion; label: string } {
  if (!promocion.activo) return { estado: 'inactiva', label: 'Inactiva' }

  const hoy = todayISO()

  if (promocion.fecha_inicio > hoy) return { estado: 'proxima', label: 'Próxima' }
  if (promocion.fecha_fin < hoy) return { estado: 'vencida', label: 'Vencida' }

  return { estado: 'activa', label: 'Vigente' }
}

const tonoEstado: Record<EstadoPromocion, 'success' | 'warning' | 'neutral' | 'danger'> = {
  activa: 'success',
  proxima: 'warning',
  vencida: 'neutral',
  inactiva: 'danger',
}

function rangoFechas(promocion: Promocion): string {
  const inicio = promocion.fecha_inicio.slice(0, 10)
  const fin = promocion.fecha_fin.slice(0, 10)

  return inicio === fin ? inicio : `${inicio} → ${fin}`
}

export function PromocionesPage() {
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Promocion | null>(null)
  const [actionId, setActionId] = useState<number | null>(null)
  const [actionError, setActionError] = useState('')

  const promociones = useApiData(() => promocionesApi.list(), [])

  const openCreate = () => {
    setEditing(null)
    setModalOpen(true)
  }

  const openEdit = (promocion: Promocion) => {
    setEditing(promocion)
    setModalOpen(true)
  }

  const toggleActivo = async (promocion: Promocion) => {
    setActionId(promocion.id)
    setActionError('')

    try {
      await promocionesApi.update(promocion.id, { activo: !promocion.activo })
      await promociones.reload()
    } catch (caught) {
      setActionError(getApiError(caught))
    } finally {
      setActionId(null)
    }
  }

  const eliminar = async (promocion: Promocion) => {
    const confirmado = await confirmarAccion({
      title: '¿Eliminar esta promoción?',
      text: `Se eliminará "${promocion.nombre}". Los precios ya cobrados no cambian.`,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Volver',
    })
    if (!confirmado) return

    setActionId(promocion.id)
    setActionError('')

    try {
      await promocionesApi.remove(promocion.id)
      await promociones.reload()
      notificarExito('Promoción eliminada')
    } catch (caught) {
      setActionError(getApiError(caught))
    } finally {
      setActionId(null)
    }
  }

  const lista = promociones.data ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ofertas"
        title="Promociones"
        description="Días de oferta con descuento sobre el precio del servicio. Se aplican automáticamente al cobrar."
        actions={
          <Button size="sm" onClick={openCreate} icon={<Plus className="size-3.5" />}>
            Nueva promoción
          </Button>
        }
      />

      {(promociones.error || actionError) && (
        <Alert tone="error" onClose={() => setActionError('')}>
          {actionError || promociones.error}
        </Alert>
      )}

      {promociones.loading ? (
        <Spinner />
      ) : lista.length === 0 ? (
        <EmptyState
          icon={<Tag className="size-5" />}
          title="Sin promociones"
          description="Crea tu primer día de oferta con un descuento."
          action={
            <Button size="sm" variant="outline" onClick={openCreate}>
              Crear promoción
            </Button>
          }
        />
      ) : (
        <>
          <Card className="hidden overflow-hidden lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line/70 bg-coal/60 text-[10px] tracking-[0.14em] text-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-bold">Promoción</th>
                  <th className="px-4 py-3 font-bold">Servicio</th>
                  <th className="px-4 py-3 font-bold">Fechas</th>
                  <th className="px-4 py-3 font-bold">Descuento</th>
                  <th className="px-4 py-3 font-bold">Estado</th>
                  <th className="px-4 py-3 text-right font-bold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {lista.map((promocion) => {
                  const { estado, label } = estadoDe(promocion)

                  return (
                    <tr key={promocion.id} className="transition hover:bg-white/2">
                      <td className="px-4 py-3.5 font-bold text-cream">{promocion.nombre}</td>
                      <td className="px-4 py-3.5 text-muted">
                        {promocion.servicio?.nombre ?? 'Todos los servicios'}
                      </td>
                      <td className="px-4 py-3.5 text-muted">{rangoFechas(promocion)}</td>
                      <td className="px-4 py-3.5 font-semibold text-gold-soft">
                        {promocion.porcentaje_descuento}%
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={tonoEstado[estado]}>{label}</Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(promocion)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-bold text-muted transition hover:border-gold/40 hover:text-gold"
                          >
                            <Pencil className="size-3.5" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => void toggleActivo(promocion)}
                            disabled={actionId === promocion.id}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
                              promocion.activo
                                ? 'border-danger/25 text-danger hover:bg-danger/10'
                                : 'border-success/30 text-success hover:bg-success/10'
                            }`}
                          >
                            {promocion.activo ? 'Desactivar' : 'Activar'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void eliminar(promocion)}
                            disabled={actionId === promocion.id}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-danger/25 bg-danger/5 px-2.5 py-1.5 text-xs font-bold text-danger transition hover:bg-danger/10 disabled:opacity-50"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {lista.map((promocion) => {
              const { estado, label } = estadoDe(promocion)

              return (
                <Card key={promocion.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-cream">{promocion.nombre}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {promocion.servicio?.nombre ?? 'Todos los servicios'}
                      </p>
                      <p className="mt-1 text-xs text-muted">{rangoFechas(promocion)}</p>
                      <p className="mt-1 text-sm font-semibold text-gold-soft">
                        -{promocion.porcentaje_descuento}%
                      </p>
                    </div>
                    <Badge tone={tonoEstado[estado]}>{label}</Badge>
                  </div>
                  <div className="mt-3 flex gap-2 border-t border-line/60 pt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => openEdit(promocion)}
                      icon={<Pencil className="size-3.5" />}
                    >
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant={promocion.activo ? 'danger' : 'secondary'}
                      className="flex-1"
                      loading={actionId === promocion.id}
                      onClick={() => void toggleActivo(promocion)}
                    >
                      {promocion.activo ? 'Desactivar' : 'Activar'}
                    </Button>
                  </div>
                </Card>
              )
            })}
          </div>
        </>
      )}

      <p className="text-xs text-muted">
        El descuento se aplica automáticamente al completar la cita: el pago y la comisión del
        barbero se calculan sobre el precio final.
      </p>

      <PromocionFormModal
        open={modalOpen}
        promocion={editing}
        onClose={() => setModalOpen(false)}
        onSaved={() => void promociones.reload()}
      />
    </div>
  )
}
