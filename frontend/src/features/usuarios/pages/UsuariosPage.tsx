import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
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
import { Input, Select } from '@/shared/components/Field'
import { PageHeader } from '@/shared/components/PageHeader'
import { Spinner } from '@/shared/components/Spinner'
import { useApiData } from '@/shared/hooks/useApiData'
import { formatDate } from '@/shared/lib/format'
import { roleLabel } from '@/shared/lib/roles'
import { confirmarAccion, notificarExito } from '@/shared/lib/sweetAlert'
import type { Usuario } from '@/shared/types'
import { useAuth } from '@/features/auth/context/AuthContext'
import { usuariosApi } from '@/features/usuarios/api'
import { UsuarioFormModal } from '@/features/usuarios/components/UsuarioFormModal'

const rolTone = (rol: Usuario['rol']): 'gold' | 'info' | 'success' => {
  if (rol === 'admin') return 'gold'
  if (rol === 'trabajador') return 'info'
  return 'success'
}

export function UsuariosPage() {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [rol, setRol] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Usuario | null>(null)
  const [actionId, setActionId] = useState<number | null>(null)
  const [actionError, setActionError] = useState('')

  const usuarios = useApiData(() => usuariosApi.list({ page }), [page])
  const opciones = useApiData(() => usuariosApi.opciones(), [])
  const meta = usuarios.data?.meta

  const filtered = (usuarios.data?.data ?? []).filter((usuario) => {
    const query = search.trim().toLowerCase()
    const nombreVinculo = usuario.empleado?.nombre ?? usuario.cliente?.nombre ?? ''
    const coincideRol = !rol || usuario.rol === rol
    const coincideBusqueda =
      !query ||
      [usuario.email, nombreVinculo]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))

    return coincideRol && coincideBusqueda
  })

  const openCreate = () => {
    setEditing(null)
    setModalOpen(true)
  }

  const openEdit = (usuario: Usuario) => {
    setEditing(usuario)
    setModalOpen(true)
  }

  const reload = () => {
    void usuarios.reload()
    void opciones.reload()
  }

  const eliminar = async (usuario: Usuario) => {
    const confirmado = await confirmarAccion({
      title: '¿Eliminar esta cuenta?',
      text: `Se eliminará el acceso de ${usuario.email}. Esta acción no se puede deshacer.`,
      confirmButtonText: 'Sí, eliminar cuenta',
      cancelButtonText: 'Volver',
    })
    if (!confirmado) return

    setActionId(usuario.id)
    setActionError('')

    try {
      await usuariosApi.remove(usuario.id)
      await reload()
      notificarExito('Cuenta eliminada', 'El acceso fue eliminado correctamente.')
    } catch (caught) {
      setActionError(getApiError(caught))
    } finally {
      setActionId(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Accesos al sistema"
        title="Usuarios"
        description="Gestiona las cuentas que pueden ingresar al panel y vincúlalas con barberos o clientes."
        actions={
          <Button size="sm" onClick={openCreate} icon={<UserPlus className="size-3.5" />}>
            Nuevo usuario
          </Button>
        }
      />

      {(actionError || usuarios.error || opciones.error) && (
        <Alert tone="error" onClose={() => setActionError('')}>
          {actionError || usuarios.error || opciones.error}
        </Alert>
      )}

      <Card className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <Input
            placeholder="Buscar por correo o nombre vinculado..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={rol} onChange={(event) => setRol(event.target.value)} className="sm:w-48">
          <option value="">Todos los roles</option>
          <option value="admin">Administrador</option>
          <option value="trabajador">Barbero</option>
          <option value="cliente">Cliente</option>
        </Select>
      </Card>

      {usuarios.loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="size-5" />}
          title="Sin usuarios"
          description={
            search || rol
              ? 'No hay cuentas que coincidan con el filtro.'
              : 'Crea la primera cuenta de acceso para el personal.'
          }
          action={
            <Button size="sm" variant="outline" onClick={openCreate}>
              Crear usuario
            </Button>
          }
        />
      ) : (
        <>
          <Card className="hidden overflow-hidden lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line/70 bg-coal/60 text-[10px] tracking-[0.14em] text-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-bold">Cuenta</th>
                  <th className="px-4 py-3 font-bold">Rol</th>
                  <th className="px-4 py-3 font-bold">Vinculado a</th>
                  <th className="px-4 py-3 font-bold">Creado</th>
                  <th className="px-4 py-3 text-right font-bold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {filtered.map((usuario) => {
                  const nombreVinculo = usuario.empleado?.nombre ?? usuario.cliente?.nombre
                  const esMiCuenta = user?.id === usuario.id

                  return (
                    <tr key={usuario.id} className="transition hover:bg-white/2">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={nombreVinculo ?? usuario.email}
                            src={usuario.empleado?.foto}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="truncate font-bold text-cream">{usuario.email}</p>
                              {esMiCuenta && <Badge tone="neutral">Tu cuenta</Badge>}
                            </div>
                            <p className="truncate text-xs text-muted">
                              {nombreVinculo ?? 'Sin ficha vinculada'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={rolTone(usuario.rol)}>{roleLabel(usuario.rol)}</Badge>
                      </td>
                      <td className="px-4 py-3.5 text-muted">
                        {usuario.empleado ? (
                          <span>
                            Barbero: <span className="text-cream">{usuario.empleado.nombre}</span>
                          </span>
                        ) : usuario.cliente ? (
                          <span>
                            Cliente: <span className="text-cream">{usuario.cliente.nombre}</span>
                          </span>
                        ) : (
                          <span className="text-amber-300">Sin vínculo</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted">
                        {usuario.created_at ? formatDate(usuario.created_at) : '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(usuario)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-bold text-muted transition hover:border-gold/40 hover:text-gold"
                          >
                            <Pencil className="size-3.5" />
                            Editar
                          </button>
                          {!esMiCuenta && (
                            <button
                              type="button"
                              onClick={() => void eliminar(usuario)}
                              disabled={actionId === usuario.id}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-danger/30 px-2.5 py-1.5 text-xs font-bold text-danger transition hover:bg-danger/10 disabled:opacity-50"
                            >
                              <Trash2 className="size-3.5" />
                              Eliminar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {filtered.map((usuario) => {
              const nombreVinculo = usuario.empleado?.nombre ?? usuario.cliente?.nombre
              const esMiCuenta = user?.id === usuario.id

              return (
                <Card key={usuario.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar
                      name={nombreVinculo ?? usuario.email}
                      src={usuario.empleado?.foto}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate font-bold text-cream">{usuario.email}</p>
                        {esMiCuenta && <Badge tone="neutral">Tu cuenta</Badge>}
                      </div>
                      <p className="truncate text-xs text-muted">
                        {nombreVinculo ?? 'Sin ficha vinculada'}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Badge tone={rolTone(usuario.rol)}>{roleLabel(usuario.rol)}</Badge>
                        <span className="text-[11px] text-muted">
                          {usuario.created_at ? formatDate(usuario.created_at) : '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex gap-2 border-t border-line/60 pt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => openEdit(usuario)}
                      icon={<Pencil className="size-3.5" />}
                    >
                      Editar
                    </Button>
                    {!esMiCuenta && (
                      <Button
                        size="sm"
                        variant="danger"
                        className="flex-1"
                        loading={actionId === usuario.id}
                        onClick={() => void eliminar(usuario)}
                        icon={<Trash2 className="size-3.5" />}
                      >
                        Eliminar
                      </Button>
                    )}
                  </div>
                </Card>
              )
            })}
          </div>

          {meta && meta.last_page > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted">
                Mostrando {meta.from ?? 0}–{meta.to ?? 0} de {meta.total}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page <= 1}
                  className="grid size-9 place-items-center rounded-lg border border-line text-muted transition hover:border-gold/40 hover:text-cream disabled:opacity-40"
                  aria-label="Página anterior"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <span className="px-2 text-xs text-muted">
                  {page} / {meta.last_page}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.min(meta.last_page, current + 1))}
                  disabled={page >= meta.last_page}
                  className="grid size-9 place-items-center rounded-lg border border-line text-muted transition hover:border-gold/40 hover:text-cream disabled:opacity-40"
                  aria-label="Página siguiente"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <UsuarioFormModal
        open={modalOpen}
        usuario={editing}
        opciones={opciones.data}
        currentUserId={user?.id}
        onClose={() => setModalOpen(false)}
        onSaved={() => void reload()}
      />

      <p className="flex items-start gap-2 text-xs text-muted">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-gold" />
        Los clientes pueden crear su cuenta desde el registro público. Aquí el administrador
        gestiona los accesos internos y puede vincular cuentas con barberos o clientes existentes.
      </p>
    </div>
  )
}
