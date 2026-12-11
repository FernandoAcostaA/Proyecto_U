import {
  Camera,
  Pencil,
  Power,
  PowerOff,
  Search,
  UserCog,
  UserPlus,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { getApiError } from '@/shared/api/client'
import { Alert } from '@/shared/components/Alert'
import { Avatar } from '@/shared/components/Avatar'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { EmptyState } from '@/shared/components/EmptyState'
import { Input } from '@/shared/components/Field'
import { PageHeader } from '@/shared/components/PageHeader'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import { formatPhone } from '@/shared/lib/format'
import type { Empleado } from '@/shared/types'
import { catalogoApi } from '@/features/catalogo/api'
import { StarRating } from '@/features/calificaciones/components/StarRating'
import { empleadosApi } from '@/features/empleados/api'
import { EmpleadoFormModal } from '@/features/empleados/components/EmpleadoFormModal'

export function EmpleadosPage() {
  const [search, setSearch] = useState('')
  const [estado, setEstado] = useState<'todos' | 'activos' | 'inactivos'>('todos')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Empleado | null>(null)
  const [actionId, setActionId] = useState<number | null>(null)
  const [actionError, setActionError] = useState('')

  const empleados = useApiData(() => empleadosApi.list(), [])
  const catalogo = useApiData(() => catalogoApi.getCatalogo(), [])

  const filtered = (empleados.data ?? []).filter((empleado) => {
    const query = search.trim().toLowerCase()
    const activo = empleado.activo !== false
    const coincideEstado =
      estado === 'todos' || (estado === 'activos' ? activo : !activo)
    const coincideBusqueda =
      !query ||
      [empleado.nombre, empleado.telefono]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))

    return coincideEstado && coincideBusqueda
  })

  const openCreate = () => {
    setEditing(null)
    setModalOpen(true)
  }

  const openEdit = (empleado: Empleado) => {
    setEditing(empleado)
    setModalOpen(true)
  }

  const toggleActivo = async (empleado: Empleado) => {
    setActionId(empleado.id)
    setActionError('')

    try {
      await empleadosApi.update(empleado.id, { activo: empleado.activo === false })
      await empleados.reload()
    } catch (caught) {
      setActionError(getApiError(caught))
    } finally {
      setActionId(null)
    }
  }

  const reload = () => {
    void empleados.reload()
    void catalogo.reload()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Equipo de barberos"
        title="Empleados"
        description="Administra datos, servicios, fotos y el estado activo de cada barbero."
        actions={
          <Button size="sm" onClick={openCreate} icon={<UserPlus className="size-3.5" />}>
            Nuevo empleado
          </Button>
        }
      />

      {(empleados.error || actionError) && (
        <Alert tone="error" onClose={() => setActionError('')}>
          {actionError || empleados.error}
        </Alert>
      )}

      <Card className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <Input
            placeholder="Buscar por nombre o WhatsApp..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-1 rounded-xl border border-line p-1">
          {[
            ['todos', 'Todos'],
            ['activos', 'Activos'],
            ['inactivos', 'Inactivos'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setEstado(value as typeof estado)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                estado === value ? 'bg-gold text-ink' : 'text-muted hover:text-cream'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </Card>

      {empleados.loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="size-5" />}
          title="Sin empleados"
          description={
            search || estado !== 'todos'
              ? 'No hay barberos que coincidan con el filtro.'
              : 'Registra el primer barbero del equipo.'
          }
          action={
            <Button size="sm" variant="outline" onClick={openCreate}>
              Registrar empleado
            </Button>
          }
        />
      ) : (
        <>
          <Card className="hidden overflow-hidden lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line/70 bg-coal/60 text-[10px] tracking-[0.14em] text-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-bold">Empleado</th>
                  <th className="px-4 py-3 font-bold">Contacto</th>
                  <th className="px-4 py-3 font-bold">Servicios</th>
                  <th className="px-4 py-3 font-bold">Comisión</th>
                  <th className="px-4 py-3 font-bold">Estado</th>
                  <th className="px-4 py-3 text-right font-bold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {filtered.map((empleado) => (
                  <tr key={empleado.id} className="transition hover:bg-white/2">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openEdit(empleado)}
                          className="relative shrink-0 rounded-full"
                          title="Cambiar foto"
                          aria-label={`Cambiar foto de ${empleado.nombre}`}
                        >
                          <Avatar name={empleado.nombre} src={empleado.foto} size="sm" />
                          <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full border border-line bg-ink text-gold">
                            <Camera className="size-3" />
                          </span>
                        </button>
                        <div>
                          <p className="font-bold text-cream">{empleado.nombre}</p>
                          <div className="mt-1 flex items-center gap-1.5">
                            <StarRating value={empleado.calificacion_promedio ?? 0} size="sm" />
                            <span className="text-[10px] text-muted">
                              {empleado.calificacion_promedio
                                ? `${empleado.calificacion_promedio.toFixed(1)} (${empleado.total_calificaciones ?? 0})`
                                : 'Sin calificaciones'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-cream">
                      {formatPhone(empleado.telefono) || 'Sin WhatsApp'}
                    </td>
                    <td className="px-4 py-3.5 text-muted">
                      {empleado.servicios?.length ?? 0}
                    </td>
                    <td className="px-4 py-3.5 text-muted">
                      {empleado.comision_base != null ? `${empleado.comision_base}%` : '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={empleado.activo === false ? 'danger' : 'success'}>
                        {empleado.activo === false ? 'Inactivo' : 'Activo'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(empleado)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-bold text-muted transition hover:border-gold/40 hover:text-gold"
                        >
                          <Pencil className="size-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleActivo(empleado)}
                          disabled={actionId === empleado.id}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
                            empleado.activo === false
                              ? 'border-success/30 text-success hover:bg-success/10'
                              : 'border-danger/30 text-danger hover:bg-danger/10'
                          }`}
                        >
                          {empleado.activo === false ? (
                            <Power className="size-3.5" />
                          ) : (
                            <PowerOff className="size-3.5" />
                          )}
                          {empleado.activo === false ? 'Activar' : 'Desactivar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {filtered.map((empleado) => (
              <Card key={empleado.id} className="p-4">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => openEdit(empleado)}
                    className="relative shrink-0 rounded-full"
                    title="Cambiar foto"
                    aria-label={`Cambiar foto de ${empleado.nombre}`}
                  >
                    <Avatar name={empleado.nombre} src={empleado.foto} size="md" />
                    <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full border border-line bg-ink text-gold">
                      <Camera className="size-3" />
                    </span>
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-cream">{empleado.nombre}</p>
                    <p className="truncate text-xs text-muted">
                      {formatPhone(empleado.telefono) || 'Sin WhatsApp'}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {empleado.servicios?.length ?? 0} servicios ·{' '}
                      {empleado.comision_base != null ? `${empleado.comision_base}%` : 'Sin comisión'}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <StarRating value={empleado.calificacion_promedio ?? 0} size="sm" />
                      <span className="text-[10px] text-muted">
                        {empleado.calificacion_promedio
                          ? `${empleado.calificacion_promedio.toFixed(1)} (${empleado.total_calificaciones ?? 0})`
                          : 'Sin calificaciones'}
                      </span>
                    </div>
                  </div>
                  <Badge tone={empleado.activo === false ? 'danger' : 'success'}>
                    {empleado.activo === false ? 'Inactivo' : 'Activo'}
                  </Badge>
                </div>
                <div className="mt-3 flex gap-2 border-t border-line/60 pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => openEdit(empleado)}
                    icon={<Pencil className="size-3.5" />}
                  >
                    Editar
                  </Button>
                  <Button
                    size="sm"
                    variant={empleado.activo === false ? 'secondary' : 'danger'}
                    className="flex-1"
                    loading={actionId === empleado.id}
                    onClick={() => void toggleActivo(empleado)}
                    icon={
                      empleado.activo === false ? (
                        <Power className="size-3.5" />
                      ) : (
                        <PowerOff className="size-3.5" />
                      )
                    }
                  >
                    {empleado.activo === false ? 'Activar' : 'Desactivar'}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <EmpleadoFormModal
        open={modalOpen}
        empleado={editing}
        servicios={catalogo.data?.servicios ?? []}
        onClose={() => setModalOpen(false)}
        onSaved={() => void reload()}
      />

      <p className="flex items-center gap-2 text-xs text-muted">
        <UserCog className="size-3.5 text-gold" />
        Los barberos inactivos no aparecen en el catálogo ni en la disponibilidad pública.
      </p>
    </div>
  )
}
