import { Percent, Pencil, Plus, Scissors, Tag, Trash2, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { EmptyState } from '@/shared/components/EmptyState'
import { Field, Input } from '@/shared/components/Field'
import { PageHeader } from '@/shared/components/PageHeader'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import { formatCurrency, formatDuration } from '@/shared/lib/format'
import { confirmarAccion, notificarExito } from '@/shared/lib/sweetAlert'
import type { Servicio } from '@/shared/types'
import { serviciosApi } from '@/features/servicios/api'
import { ServicioFormModal } from '@/features/servicios/components/ServicioFormModal'

export function ServiciosPage() {
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Servicio | null>(null)
  const [actionId, setActionId] = useState<number | null>(null)
  const [actionError, setActionError] = useState('')
  const [comisionError, setComisionError] = useState('')
  const [savingComision, setSavingComision] = useState(false)

  const servicios = useApiData(() => serviciosApi.list(), [])
  const ajustes = useApiData(() => serviciosApi.getAjustes(), [])
  const [comisionBarbero, setComisionBarbero] = useState('')

  useEffect(() => {
    if (ajustes.data) {
      setComisionBarbero(String(ajustes.data.comision_barbero_porcentaje))
    }
  }, [ajustes.data])

  const barberiaCalculada = comisionBarbero.trim()
    ? Math.round((100 - Number(comisionBarbero)) * 100) / 100
    : null

  const openCreate = () => {
    setEditing(null)
    setModalOpen(true)
  }

  const openEdit = (servicio: Servicio) => {
    setEditing(servicio)
    setModalOpen(true)
  }

  const eliminar = async (servicio: Servicio) => {
    const confirmado = await confirmarAccion({
      title: '¿Eliminar este servicio?',
      text: `Se eliminará "${servicio.nombre}" y sus asignaciones. Las citas pasadas conservan su historial.`,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Volver',
    })
    if (!confirmado) return

    setActionId(servicio.id)
    setActionError('')

    try {
      await serviciosApi.remove(servicio.id)
      await servicios.reload()
      notificarExito('Servicio eliminado')
    } catch (caught) {
      setActionError(getApiError(caught))
    } finally {
      setActionId(null)
    }
  }

  const guardarComision = async () => {
    const valor = Number(comisionBarbero)

    if (!comisionBarbero.trim() || !Number.isFinite(valor) || valor < 0 || valor > 100) {
      setComisionError('Ingresa un porcentaje entre 0 y 100.')
      return
    }

    setSavingComision(true)
    setComisionError('')

    try {
      await serviciosApi.guardarAjustes(valor)
      await Promise.all([ajustes.reload(), servicios.reload()])
      notificarExito('Comisiones actualizadas')
    } catch (caught) {
      setComisionError(getApiError(caught))
    } finally {
      setSavingComision(false)
    }
  }

  const lista = servicios.data ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catálogo"
        title="Servicios"
        description="Gestiona los servicios de la barbería, su comisión y qué barberos pueden ofrecerlos."
        actions={
          <Button size="sm" onClick={openCreate} icon={<Plus className="size-3.5" />}>
            Nuevo servicio
          </Button>
        }
      />

      {(servicios.error || actionError) && (
        <Alert tone="error" onClose={() => setActionError('')}>
          {actionError || servicios.error}
        </Alert>
      )}

      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.18em] text-gold uppercase">
              <Percent className="size-3.5" />
              Comisiones globales
            </p>
            <p className="mt-1 max-w-md text-xs text-muted">
              Porcentaje que recibe el barbero por defecto. El resto (15% con 85) es para la
              barbería. Los servicios con comisión propia no se modifican.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <Field label="Barbero (%)">
              <Input
                type="number"
                min={0}
                max={100}
                step={0.01}
                value={comisionBarbero}
                onChange={(event) => setComisionBarbero(event.target.value)}
                className="w-28"
                placeholder="85"
              />
            </Field>
            <Field label="Barbería (%)">
              <Input
                type="number"
                value={barberiaCalculada ?? ''}
                readOnly
                className="w-28"
                placeholder="15"
              />
            </Field>
            <Button
              size="sm"
              loading={savingComision}
              onClick={() => void guardarComision()}
              icon={<Percent className="size-3.5" />}
            >
              Guardar
            </Button>
          </div>
        </div>

        {comisionError && (
          <div className="mt-3">
            <Alert tone="error" onClose={() => setComisionError('')}>
              {comisionError}
            </Alert>
          </div>
        )}
      </Card>

      {servicios.loading ? (
        <Spinner />
      ) : lista.length === 0 ? (
        <EmptyState
          icon={<Scissors className="size-5" />}
          title="Sin servicios"
          description="Registra el primer servicio del catálogo."
          action={
            <Button size="sm" variant="outline" onClick={openCreate}>
              Registrar servicio
            </Button>
          }
        />
      ) : (
        <>
          <Card className="hidden overflow-hidden lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line/70 bg-coal/60 text-[10px] tracking-[0.14em] text-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-bold">Servicio</th>
                  <th className="px-4 py-3 font-bold">Precio</th>
                  <th className="px-4 py-3 font-bold">Duración</th>
                  <th className="px-4 py-3 font-bold">Comisión</th>
                  <th className="px-4 py-3 font-bold">Barberos</th>
                  <th className="px-4 py-3 text-right font-bold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {lista.map((servicio) => (
                  <tr key={servicio.id} className="transition hover:bg-white/2">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-cream">{servicio.nombre}</p>
                      {servicio.descripcion && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-muted">
                          {servicio.descripcion}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-gold-soft">
                      {formatCurrency(servicio.precio)}
                    </td>
                    <td className="px-4 py-3.5 text-muted">
                      {formatDuration(servicio.duracion_min)}
                    </td>
                    <td className="px-4 py-3.5 text-muted">
                      {servicio.porcentaje_comision != null &&
                      Number(servicio.porcentaje_comision) > 0
                        ? `${servicio.porcentaje_comision}%`
                        : 'Global'}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={servicio.empleados?.length ? 'success' : 'warning'}>
                        {servicio.empleados?.length ?? 0} barberos
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(servicio)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-bold text-muted transition hover:border-gold/40 hover:text-gold"
                        >
                          <Pencil className="size-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => void eliminar(servicio)}
                          disabled={actionId === servicio.id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-danger/25 bg-danger/5 px-2.5 py-1.5 text-xs font-bold text-danger transition hover:bg-danger/10 disabled:opacity-50"
                        >
                          <Trash2 className="size-3.5" />
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {lista.map((servicio) => (
              <Card key={servicio.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-cream">{servicio.nombre}</p>
                    <p className="mt-0.5 text-sm font-semibold text-gold-soft">
                      {formatCurrency(servicio.precio)} · {formatDuration(servicio.duracion_min)}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Comisión:{' '}
                      {servicio.porcentaje_comision != null &&
                      Number(servicio.porcentaje_comision) > 0
                        ? `${servicio.porcentaje_comision}%`
                        : 'Global'}{' '}
                      · {servicio.empleados?.length ?? 0} barberos
                    </p>
                  </div>
                  <Badge tone={servicio.empleados?.length ? 'success' : 'warning'}>
                    {servicio.empleados?.length ?? 0}
                  </Badge>
                </div>
                <div className="mt-3 flex gap-2 border-t border-line/60 pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => openEdit(servicio)}
                    icon={<Pencil className="size-3.5" />}
                  >
                    Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    className="flex-1"
                    loading={actionId === servicio.id}
                    onClick={() => void eliminar(servicio)}
                    icon={<Trash2 className="size-3.5" />}
                  >
                    Eliminar
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <p className="flex items-center gap-2 text-xs text-muted">
        <Users className="size-3.5 text-gold" />
        Un barbero solo podrá agendar citas de los servicios que tiene asignados.
      </p>
      <p className="flex items-center gap-2 text-xs text-muted">
        <Tag className="size-3.5 text-gold" />
        Crea días de oferta en la sección Promociones del menú.
      </p>

      <ServicioFormModal
        open={modalOpen}
        servicio={editing}
        onClose={() => setModalOpen(false)}
        onSaved={() => void servicios.reload()}
      />
    </div>
  )
}
